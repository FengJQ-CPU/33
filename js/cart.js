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

function calcTotal() {
    let goodsTotal = 0;
    let carryFee = 0;
    let shippingFee = 0;
    cartList.forEach(item => {
        goodsTotal += item.price * item.num;
        carryFee += (Number(item.carryFee) || 0) * item.num;
        shippingFee += (Number(item.shippingFee) || 0) * item.num;
    });

    const total = goodsTotal + carryFee + shippingFee;

    document.getElementById('goodsTotal').innerText = goodsTotal.toFixed(2);
    document.getElementById('carryFee').innerText = carryFee.toFixed(2);
    document.getElementById('shippingFee').innerText = shippingFee.toFixed(2);
    document.getElementById('orderTotal').innerText = total.toFixed(2);
}

document.getElementById('submitOrder').addEventListener('click', function() {
    const name = document.getElementById('receiveName').value.trim();
    const phone = document.getElementById('receivePhone').value.trim();
    const address = document.getElementById('receiveAddress').value.trim();

    if (!name || !phone || !address) {
        alert('请填写完整的收货信息');
        return;
    }
    if (cartList.length === 0) {
        alert('购物车是空的，请先添加商品');
        return;
    }

    // 生成订单并保存到本地存储，供管理员后台查看
    const order = {
        id: 'YW' + Date.now(),
        goods: JSON.parse(JSON.stringify(cartList)),
        goodsTotal: document.getElementById('goodsTotal').innerText,
        carryFee: document.getElementById('carryFee').innerText,
        shippingFee: document.getElementById('shippingFee').innerText,
        totalPrice: document.getElementById('orderTotal').innerText,
        receiveName: name,
        receivePhone: phone,
        receiveAddress: address,
        createTime: new Date().toLocaleString('zh-CN'),
        status: '待处理'
    };

    const orders = JSON.parse(localStorage.getItem('yingwei_orders')) || [];
    orders.unshift(order);
    localStorage.setItem('yingwei_orders', JSON.stringify(orders));

    // 清空购物车
    cartList = [];
    localStorage.setItem('yingwei_cart', JSON.stringify(cartList));
    renderCart();
    calcTotal();

    alert('订单提交成功！订单号：' + order.id + '\n我们会尽快联系您配送');
});

window.onload = function() {
    renderCart();
    calcTotal();
};
