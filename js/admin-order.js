// 获取全部订单
async function getAllOrders() {
  const { data, error } = await sbClient
    .from('orders')
    .select('*')
    .order('create_time', { ascending: false });

  if (error) {
    console.error('读取订单失败：', error.message);
    return [];
  }
  return data;
}

// 更新订单状态
async function updateOrderStatus(orderId, status) {
  const { error } = await sbClient
    .from('orders')
    .update({ status: status })
    .eq('id', orderId);

  if (error) {
    alert('更新失败：' + error.message);
    throw error;
  }
}

// 删除订单
async function deleteOrder(orderId) {
  const { error } = await sbClient
    .from('orders')
    .delete()
    .eq('id', orderId);

  if (error) {
    alert('删除失败：' + error.message);
    throw error;
  }
}

// 渲染订单列表
async function renderOrders() {
  const orders = await getAllOrders();
  const list = document.getElementById('orderList');
  if (!list) return;

  let html = '';
  orders.forEach(order => {
    let goodsHtml = '';
    order.goods.forEach(item => {
      goodsHtml += `${item.name} × ${item.num}<br>`;
    });

    html += `
    <div class="order-card">
      <div class="order-header">
        <span>订单号：${order.id}</span>
        <span>状态：${order.status}</span>
        <span>支付：${order.pay_status}</span>
        <span>总价：¥${order.total_price.toFixed(2)}</span>
      </div>
      <div class="order-body">
        <p><strong>商品：</strong><br>${goodsHtml}</p>
        <p><strong>收货人：</strong>${order.receive_name} ${order.receive_phone}</p>
        <p><strong>地址：</strong>${order.receive_address} ${order.floor || ''}</p>
        <p><strong>电梯：</strong>${order.has_elevator || '—'}</p>
        <p><strong>下单时间：</strong>${new Date(order.create_time).toLocaleString('zh-CN')}</p>
      </div>
      <div class="order-footer">
        <button onclick="handleMarkProcess(${order.id})">标记已处理</button>
        <button onclick="handleDeleteOrder(${order.id})">删除订单</button>
      </div>
    </div>`;
  });

  list.innerHTML = html;
}

// 标记已处理
async function handleMarkProcess(id) {
  if (!confirm('确定标记为已处理？')) return;
  await updateOrderStatus(id, '已处理');
  await renderOrders();
}

// 删除订单
async function handleDeleteOrder(id) {
  if (!confirm('确定删除该订单？')) return;
  await deleteOrder(id);
  await renderOrders();
}

// 页面加载
window.addEventListener('load', async function() {
  await renderOrders();
});
// 页面加载时刷新管理员权限显示
window.addEventListener('load', async function() {
  const isAdmin = await checkAdminLogin();
  if (isAdmin) {
    document.querySelectorAll('.admin-only').forEach(el => {
      el.style.display = 'inline-block';
    });
  }
});
async function updateAdminPassword() {
  const oldPwd = document.getElementById('oldAdminPwd').value.trim();
  const newPwd = document.getElementById('newAdminPwd').value.trim();
  const confirmPwd = document.getElementById('newAdminPwd2').value.trim();

  if (!oldPwd || !newPwd || !confirmPwd) {
    document.getElementById('accountTip').innerText = '请填写完整信息';
    return;
  }
  if (newPwd.length < 6) {
    document.getElementById('accountTip').innerText = '新密码至少6位';
    return;
  }
  if (newPwd !== confirmPwd) {
    document.getElementById('accountTip').innerText = '两次输入的新密码不一致';
    return;
  }

  // 验证当前密码
  const { data: userData } = await sbClient.auth.getUser();
  const { error: verifyError } = await sbClient.auth.signInWithPassword({
    email: userData.user.email,
    password: oldPwd
  });
  if (verifyError) {
    document.getElementById('accountTip').innerText = '当前密码错误';
    return;
  }

  // 更新云端密码
  const { error } = await sbClient.auth.updateUser({
    password: newPwd
  });

  if (error) {
    document.getElementById('accountTip').innerText = '修改失败：' + error.message;
    return;
  }

  alert('密码修改成功，请重新登录');
  await sbClient.auth.signOut();
  location.href = 'login.html';
}
