// 读取本地订单
function getOrders() {
    return JSON.parse(localStorage.getItem('yingwei_orders')) || [];
}

function saveOrders(orders) {
    localStorage.setItem('yingwei_orders', JSON.stringify(orders));
}

// 渲染订单列表
function renderOrders() {
    const orderList = document.getElementById('orderList');
    const orders = getOrders();

    if (orders.length === 0) {
        orderList.innerHTML = '<div class="empty-order">暂无订单</div>';
        return;
    }

    let html = '';
    orders.forEach(order => {
        const paid = order.payStatus === '已付款';
        const payClass = paid ? 'status-done' : 'status-pending';
        const payText = paid ? '已付款' : '待付款';
        const payMethod = order.payMethod || '—';
        const payTime = order.payTime || '—';
        const statusClass = order.status === '已处理' ? 'status-done' : 'status-pending';

        let goodsHtml = '';
        order.goods.forEach(item => {
            const subtotal = (item.price * item.num).toFixed(2);
            goodsHtml +=
                '<div class="goods-row">' +
                '<span>' + item.name + ' × ' + item.num + '</span>' +
                '<span>¥ ' + subtotal + '</span>' +
                '</div>';
        });

        html +=
            '<div class="order-item">' +
            '<div class="order-header">' +
            '<div class="order-info">' +
            '<span>订单号：' + order.id + '</span>' +
            '<span>下单时间：' + order.createTime + '</span>' +
            '<span>支付方式：' + payMethod + '</span>' +
            '<span>付款时间：' + payTime + '</span>' +
            '</div>' +
            '<div class="btn-group">' +
            '<span class="status-tag ' + payClass + '">' + payText + '</span>' +
            '<span class="status-tag ' + statusClass + '">' + order.status + '</span>' +
            '</div>' +
            '</div>' +
            '<div class="order-body">' +
            '<div class="order-goods">' +
            '<h4>商品明细</h4>' +
            goodsHtml +
            '</div>' +
            '<div class="order-address">' +
            '<h4>收货信息</h4>' +
            '<p>收货人：' + order.receiveName + '</p>' +
            '<p>联系电话：' + order.receivePhone + '</p>' +
            '<p>收货地址：' + order.receiveAddress + '</p>' +
            '<p>电梯情况：' + (order.elevator || '—') + '</p>' +
            '<div class="order-fees">' +
            '<div>商品总价：¥ ' + order.goodsTotal + '</div>' +
            '<div>搬运费：¥ ' + order.carryFee + '</div>' +
            '<div>运费：¥ ' + order.shippingFee + '</div>' +
            '<div>无电梯加价：¥ ' + (order.elevatorExtra || '0.00') + '</div>' +
            '</div>' +
            '</div>' +
            '</div>' +
            '<div class="order-footer">' +
            '<span class="total-text">订单总价：¥ ' + order.totalPrice + '</span>' +
            '<div class="btn-group">' +
            (paid && order.status !== '已处理'
                ? '<button class="btn-small btn-done" onclick="markDone(\'' + order.id + '\')">标记已处理</button>'
                : '') +
            (!paid ? '<span class="unpaid-tip">未付款，暂不可处理</span>' : '') +
            '<button class="btn-small btn-del" onclick="delOrder(\'' + order.id + '\')">删除订单</button>' +
            '</div>' +
            '</div>' +
            '</div>';
    });

    orderList.innerHTML = html;
}

// 标记已处理（仅已付款订单可操作）
function markDone(id) {
    const orders = getOrders();
    const order = orders.find(o => o.id === id);
    if (order) {
        if (order.payStatus !== '已付款') {
            alert('该订单尚未付款，不能标记为已处理');
            return;
        }
        order.status = '已处理';
        saveOrders(orders);
        renderOrders();
    }
}

// 删除订单
function delOrder(id) {
    if (!confirm('确定删除该订单吗？')) return;
    let orders = getOrders();
    orders = orders.filter(o => o.id !== id);
    saveOrders(orders);
    renderOrders();
}

window.addEventListener('load', function() {
    // 非管理员禁止访问订单后台
    if (!isAdminLogin()) {
        alert('请先以管理员身份登录');
        window.location.href = '../index.html';
        return;
    }
    renderOrders();
});
