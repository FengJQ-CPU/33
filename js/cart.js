let cartList = JSON.parse(localStorage.getItem('yingwei_cart')) || [];

function renderCart() {
    const cartBox = document.getElementById('cartList');
    if (cartList.length === 0) {
        cartBox.innerHTML = '<div class="empty-cart">购物车是空的，快去选购商品吧~</div>';
        return;
    }

    let html = '';
    cartList.forEach(item => {
        html += `
        <div class="cart-item">
            <div class="cart-item-img">
                <img src="${imgSrc(item.img)}" alt="${item.name}">
            </div>
            <div class="cart-item-info">
                <h4>${item.name}</h4>
                <p class="spec">${item.spec}</p>
            </div>
            <div class="cart-item-price">¥ ${item.price.toFixed(2)}</div>
            <div class="num-control">
                <button onclick="changeNum(${item.id}, 'minus')">-</button>
                <input type="text" value="${item.num}" readonly>
                <button onclick="changeNum(${item.id}, 'add')">+</button>
            </div>
            <div class="cart-item-subtotal">¥ ${(item.price * item.num).toFixed(2)}</div>
            <span class="del-btn" onclick="delItem(${item.id})">删除</span>
        </div>
        `;
    });
    cartBox.innerHTML = html;
}

function changeNum(id, type) {
    const item = cartList.find(i => i.id === id);
    if (type === 'add') {
        item.num++;
    } else {
        if (item.num > 1) item.num--;
    }
    localStorage.setItem('yingwei_cart', JSON.stringify(cartList));
    renderCart();
    calcTotal();
}

function delItem(id) {
    if (confirm('确定删除该商品吗？')) {
        cartList = cartList.filter(i => i.id !== id);
        localStorage.setItem('yingwei_cart', JSON.stringify(cartList));
        renderCart();
        calcTotal();
    }
}

function getElevatorValue() {
    const checked = document.querySelector('input[name="elevator"]:checked');
    return checked ? checked.value : '有电梯';
}

function calcTotal() {
    let goodsTotal = 0;
    let carryFee = 0;
    let shippingFee = 0;
    cartList.forEach(item => {
        goodsTotal += item.price * item.num;
        carryFee += (Number(item.carryFee) || 0) * item.num;
        shippingFee += (Number(item.shippingFee) || 0) * item.num;
    });

    const cfg = getSiteConfig();
    const elevator = getElevatorValue();
    const elevatorExtra = elevator === '无电梯' ? (Number(cfg.elevatorExtraFee) || 0) : 0;
    const total = goodsTotal + carryFee + shippingFee + elevatorExtra;

    document.getElementById('goodsTotal').innerText = goodsTotal.toFixed(2);
    document.getElementById('carryFee').innerText = carryFee.toFixed(2);
    document.getElementById('shippingFee').innerText = shippingFee.toFixed(2);
    document.getElementById('elevatorExtra').innerText = elevatorExtra.toFixed(2);
    document.getElementById('orderTotal').innerText = total.toFixed(2);
}

// 管理员：修改无电梯加价金额
function editElevatorFee() {
    const cfg = getSiteConfig();
    openModal('无电梯加价设置', [
        { key: 'fee', label: '无电梯（楼梯房）额外加价（元）', value: String(cfg.elevatorExtraFee), required: true }
    ], function(data) {
        const fee = Number(data.fee);
        if (isNaN(fee) || fee < 0) {
            alert('请输入有效的非负金额');
            return;
        }
        cfg.elevatorExtraFee = fee;
        saveSiteConfig(cfg);
        alert('加价金额已保存');
        calcTotal();
    });
}

let pendingOrderId = null;

document.getElementById('submitOrder').addEventListener('click', function() {
    const name = document.getElementById('receiveName').value.trim();
    const phone = document.getElementById('receivePhone').value.trim();
    const address = document.getElementById('receiveAddress').value.trim();
    const elevator = document.querySelector('input[name="elevator"]:checked').value;

    if (!name || !phone || !address) {
        alert('请填写完整的收货信息');
        return;
    }
    if (cartList.length === 0) {
        alert('购物车是空的，请先添加商品');
        return;
    }

    // 生成订单（待付款）并保存到本地存储，供管理员后台查看
    const order = {
        id: 'YW' + Date.now(),
        goods: JSON.parse(JSON.stringify(cartList)),
        goodsTotal: document.getElementById('goodsTotal').innerText,
        carryFee: document.getElementById('carryFee').innerText,
        shippingFee: document.getElementById('shippingFee').innerText,
        elevatorExtra: document.getElementById('elevatorExtra').innerText,
        totalPrice: document.getElementById('orderTotal').innerText,
        receiveName: name,
        receivePhone: phone,
        receiveAddress: address,
        elevator: elevator,
        createTime: new Date().toLocaleString('zh-CN'),
        status: '待处理',
        payStatus: '待付款',
        payMethod: '',
        payTime: ''
    };

    const orders = JSON.parse(localStorage.getItem('yingwei_orders')) || [];
    orders.unshift(order);
    localStorage.setItem('yingwei_orders', JSON.stringify(orders));
    pendingOrderId = order.id;

    openPayModal(order);
});

// ========== 模拟收银台 ==========
function openPayModal(order) {
    closePayModal();
    const mask = document.createElement('div');
    mask.className = 'modal-mask';
    mask.id = 'payModal';
    mask.innerHTML =
        '<div class="modal-box pay-box">' +
        '<h3>收银台（演示支付）</h3>' +
        '<div class="pay-amount">应付金额 <span>¥ <b id="payAmount">' + order.totalPrice + '</b></span></div>' +
        '<div class="pay-order-no">订单号：' + order.id + '</div>' +
        '<div class="pay-methods">' +
        '<label><input type="radio" name="payMethod" value="微信支付" checked> 微信支付</label>' +
        '<label><input type="radio" name="payMethod" value="支付宝"> 支付宝</label>' +
        '</div>' +
        '<div class="pay-qrcode"><div class="qr-placeholder"></div><p>模拟收款码（仅演示，不发生真实资金）</p></div>' +
        '<div class="modal-btns">' +
        '<button class="btn-orange" id="payCancel">取消支付</button>' +
        '<button class="btn-primary" id="payConfirm">确认支付</button>' +
        '</div>' +
        '</div>';
    document.body.appendChild(mask);

    document.getElementById('payCancel').onclick = function() {
        closePayModal();
        alert('已取消支付，订单保留为待付款');
    };
    document.getElementById('payConfirm').onclick = confirmPay;
}

function confirmPay() {
    const method = document.querySelector('input[name="payMethod"]:checked').value;
    const orders = JSON.parse(localStorage.getItem('yingwei_orders')) || [];
    const order = orders.find(o => o.id === pendingOrderId);
    if (order) {
        order.payStatus = '已付款';
        order.payMethod = method;
        order.payTime = new Date().toLocaleString('zh-CN');
        localStorage.setItem('yingwei_orders', JSON.stringify(orders));
    }
    closePayModal();

    // 支付成功后清空购物车
    cartList = [];
    localStorage.setItem('yingwei_cart', JSON.stringify(cartList));
    renderCart();
    calcTotal();

    alert('支付成功！订单号：' + pendingOrderId + '\n我们会尽快为您安排配送');
}

function closePayModal() {
    const old = document.getElementById('payModal');
    if (old) old.remove();
}

window.onload = function() {
    renderCart();
    calcTotal();
    document.querySelectorAll('input[name="elevator"]').forEach(r => {
        r.addEventListener('change', calcTotal);
    });
    document.getElementById('elevatorFeeBtn').onclick = editElevatorFee;
    if (isAdminLogin()) {
        document.getElementById('elevatorFeeBtn').style.display = 'inline-flex';
    }
};
