// 数据库订单行 → 前端订单对象
function rowToOrder(r) {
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
        elevator: r.elevator || '—',
        createTime: r.create_time,
        status: r.status,
        payStatus: r.pay_status,
        payMethod: r.pay_method || '—',
        payTime: r.pay_time || '—'
    };
}

async function getOrders() {
    if (!sbClient) return [];
    const { data, error } = await sbClient
        .from('orders')
        .select('*')
        .order('create_time', { ascending: false });
    if (error) {
        console.error('读取订单失败：', error.message);
        return [];
    }
    return data.map(rowToOrder);
}

// 渲染订单列表
async function renderOrders() {
    const orderList = document.getElementById('orderList');
    const orders = await getOrders();

    if (orders.length === 0) {
        orderList.innerHTML = '<div class="empty-order">暂无订单</div>';
        return;
    }

    let html = '';
    orders.forEach(order => {
        const paid = order.payStatus === '已付款';
        const payClass = paid ? 'status-done' : 'status-pending';
        const payText = paid ? '已付款' : '待付款';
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
            '<span>支付方式：' + order.payMethod + '</span>' +
            '<span>付款时间：' + order.payTime + '</span>' +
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
            '<p>电梯情况：' + order.elevator + '</p>' +
            '<div class="order-fees">' +
            '<div>商品总价：¥ ' + order.goodsTotal + '</div>' +
            '<div>搬运费：¥ ' + order.carryFee + '</div>' +
            '<div>运费：¥ ' + order.shippingFee + '</div>' +
            '<div>无电梯加价：¥ ' + order.elevatorExtra + '</div>' +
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
async function markDone(id) {
    const orders = await getOrders();
    const order = orders.find(o => o.id === id);
    if (!order) return;
    if (order.payStatus !== '已付款') {
        alert('该订单尚未付款，不能标记为已处理');
        return;
    }
    await sbClient.from('orders').update({ status: '已处理' }).eq('id', id);
    await renderOrders();
}

// 删除订单
async function delOrder(id) {
    if (!confirm('确定删除该订单吗？')) return;
    await sbClient.from('orders').delete().eq('id', id);
    await renderOrders();
}

// 渲染当前管理员账号（云端版账号在 Supabase Authentication 后台管理）
function renderAdminAccount() {
    document.getElementById('curAdminName').value = getAdmin().username;
}

// 账号/密码在 Supabase 后台修改，前端仅提示
function saveAdminAccount() {
    alert('云端版账号与密码请在 Supabase 后台 Authentication → Users 中修改');
}

window.addEventListener('load', async function() {
    const logged = await initSession();
    // 非管理员禁止访问订单后台（initSession 已等待令牌恢复并重试，避免刷新瞬间误判）
    if (!logged || !isAdminLogin()) {
        alert('登录状态已失效，请重新登录');
        window.location.href = 'login.html';
        return;
    }
    renderAdminAccount();
    await renderOrders();
    const saveBtn = document.getElementById('saveAdminBtn');
    if (saveBtn) saveBtn.addEventListener('click', saveAdminAccount);
});
