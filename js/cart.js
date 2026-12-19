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
    ], async function(data) {
        const fee = Number(data.fee);
        if (isNaN(fee) || fee < 0) {
            alert('请输入有效的非负金额');
            return;
        }
        cfg.elevatorExtraFee = fee;
        await saveSiteConfig(cfg);
        alert('加价金额已保存');
        calcTotal();
    });
}

let pendingOrderId = null;

// 数据库订单行 → 前端订单对象
function orderRowToFront(r) {
    return {
        id: r.id,
        goods: r.goods,
        goodsTotal: Number(r.goods_total).toFixed(2),
        carryFee: Number(r.carry_fee).toFixed(2),
        shippingFee: Number(r.shipping_fee).toFixed(2),
        elevatorExtra: Number(r.extra_fee || 0).toFixed(2),
        totalPrice: Number(r.total_price).toFixed(2),
        receiveName: r.receive_name,
        receivePhone: r.receive_phone,
        receiveAddress: r.receive_address,
        elevator: r.elevator,
        createTime: r.create_time,
        status: r.status,
        payStatus: r.pay_status,
        payMethod: r.pay_method || '',
        payTime: r.pay_time || ''
    };
}

document.getElementById('submitOrder').addEventListener('click', async function() {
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

    const row = {
        goods: JSON.parse(JSON.stringify(cartList)),
        goods_total: Number(document.getElementById('goodsTotal').innerText),
        carry_fee: Number(document.getElementById('carryFee').innerText),
        shipping_fee: Number(document.getElementById('shippingFee').innerText),
        extra_fee: Number(document.getElementById('elevatorExtra').innerText),
        total_price: Number(document.getElementById('orderTotal').innerText),
        receive_name: name,
        receive_phone: phone,
        receive_address: address,
        elevator: elevator,
        status: '待处理',
        pay_status: '待付款'
    };

    const { data: inserted, error } = await sbClient.from('orders').insert([row]).select();
    if (error) {
        const msg = error.message || '';
        if (error.code === '42501' || /row-level security/i.test(msg)) {
            alert('下单失败：数据库还没开放订单写入权限。\n请在 Supabase 后台 SQL Editor 运行一次「一键修复数据库.sql」后重试。');
        } else if (/Could not find the .* column/i.test(msg)) {
            alert('下单失败：订单表缺少字段。\n请在 Supabase 后台 SQL Editor 运行一次「一键修复数据库.sql」后重试。\n\n原始信息：' + msg);
        } else {
            alert('下单失败：' + msg);
        }
        return;
    }
    const saved = inserted[0];
    pendingOrderId = saved.id;
    openPayModal(orderRowToFront(saved));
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

async function confirmPay() {
    const method = document.querySelector('input[name="payMethod"]:checked').value;
    const { error } = await sbClient.from('orders').update({
        pay_status: '已付款',
        pay_method: method,
        pay_time: new Date().toISOString()
    }).eq('id', pendingOrderId);

    if (error) {
        alert('支付状态更新失败：' + error.message + '\n若提示缺少 pay_method/pay_time 等列，请执行随包的 orders 补列 SQL。');
        return;
    }

    closePayModal();

    // 支付成功后清空购物车（购物车保留本地）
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

window.onload = async function() {
    await initSession();
    await loadSiteConfig();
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
