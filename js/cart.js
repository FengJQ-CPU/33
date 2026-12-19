let cartList = [];
let siteConfig = {};

// 页面加载初始化
window.addEventListener('load', async function() {
  siteConfig = await getSiteConfig();
  loadCartFromLocal();
  renderCart();
  bindElevatorEvent();
});

// 从本地读取购物车（购物车保留本地，提交订单再进云端）
function loadCartFromLocal() {
  const local = localStorage.getItem('yingwei_cart');
  cartList = local ? JSON.parse(local) : [];
}

// 保存购物车到本地
function saveCartToLocal() {
  localStorage.setItem('yingwei_cart', JSON.stringify(cartList));
}

// 加入购物车
async function addToCart(productId) {
  const products = await getProducts();
  const product = products.find(p => p.id === productId);
  if (!product) return;

  const exist = cartList.find(item => item.id === productId);
  if (exist) {
    exist.num += 1;
  } else {
    cartList.push({
      id: product.id,
      name: product.name,
      price: product.price,
      image: product.image,
      num: 1
    });
  }
  saveCartToLocal();
  alert('已加入购物车');
}

// 渲染购物车
function renderCart() {
  const tbody = document.getElementById('cartTbody');
  if (!tbody) return;

  let html = '';
  let goodsTotal = 0;

  cartList.forEach(item => {
    const subtotal = item.price * item.num;
    goodsTotal += subtotal;
    html += `
    <tr>
      <td><img src="${item.image || 'images/default.jpg'}" width="60" alt="${item.name}"></td>
      <td>${item.name}</td>
      <td>¥${item.price.toFixed(2)}</td>
      <td>
        <button onclick="changeNum(${item.id}, -1)">-</button>
        <span>${item.num}</span>
        <button onclick="changeNum(${item.id}, 1)">+</button>
      </td>
      <td>¥${subtotal.toFixed(2)}</td>
      <td><button onclick="removeCart(${item.id})">删除</button></td>
    </tr>`;
  });

  tbody.innerHTML = html;
  document.getElementById('goodsTotal').innerText = goodsTotal.toFixed(2);
  calculateTotal();
}

// 修改数量
function changeNum(id, delta) {
  const item = cartList.find(i => i.id === id);
  if (!item) return;
  item.num += delta;
  if (item.num < 1) item.num = 1;
  saveCartToLocal();
  renderCart();
}

// 删除购物车项
function removeCart(id) {
  cartList = cartList.filter(item => item.id !== id);
  saveCartToLocal();
  renderCart();
}

// 绑定电梯选项事件
function bindElevatorEvent() {
  const elevatorYes = document.getElementById('elevatorYes');
  const elevatorNo = document.getElementById('elevatorNo');
  if (!elevatorYes || !elevatorNo) return;

  [elevatorYes, elevatorNo].forEach(radio => {
    radio.addEventListener('change', calculateTotal);
  });
}

// 计算总价
function calculateTotal() {
  const goodsTotal = parseFloat(document.getElementById('goodsTotal').innerText) || 0;
  const carryFee = 20; // 默认搬运费
  const shippingFee = 10; // 默认运费
  let extraFee = 0;

  const elevatorNo = document.getElementById('elevatorNo');
  if (elevatorNo && elevatorNo.checked) {
    extraFee = siteConfig.elevator_extra_fee || 10;
  }

  document.getElementById('carryFee').innerText = carryFee.toFixed(2);
  document.getElementById('shippingFee').innerText = shippingFee.toFixed(2);
  document.getElementById('extraFee').innerText = extraFee.toFixed(2);
  document.getElementById('orderTotal').innerText = (goodsTotal + carryFee + shippingFee + extraFee).toFixed(2);
}

// 提交订单
async function submitOrder() {
  const name = document.getElementById('receiveName').value.trim();
  const phone = document.getElementById('receivePhone').value.trim();
  const address = document.getElementById('receiveAddress').value.trim();
  const floor = document.getElementById('floor').value.trim();

  if (!name || !phone || !address) {
    alert('请填写完整收货信息');
    return;
  }
  if (cartList.length === 0) {
    alert('购物车是空的');
    return;
  }

  const goodsTotal = parseFloat(document.getElementById('goodsTotal').innerText);
  const carryFee = parseFloat(document.getElementById('carryFee').innerText);
  const shippingFee = parseFloat(document.getElementById('shippingFee').innerText);
  const extraFee = parseFloat(document.getElementById('extraFee').innerText);
  const totalPrice = parseFloat(document.getElementById('orderTotal').innerText);
  const hasElevator = document.getElementById('elevatorYes').checked ? '有电梯' : '无电梯';

  const order = {
    goods: JSON.parse(JSON.stringify(cartList)),
    goods_total: goodsTotal,
    carry_fee: carryFee,
    shipping_fee: shippingFee,
    extra_fee: extraFee,
    total_price: totalPrice,
    receive_name: name,
    receive_phone: phone,
    receive_address: address,
    floor: floor,
    has_elevator: hasElevator,
    status: '待处理',
    pay_status: '待付款'
  };

  const { data, error } = await sbClient
    .from('orders')
    .insert([order])
    .select();

  if (error) {
    alert('下单失败：' + error.message);
    return;
  }

  alert('订单提交成功！订单号：' + data[0].id);
  cartList = [];
  saveCartToLocal();
  location.href = '../index.html';
}
// 页面加载时刷新管理员权限显示
window.addEventListener('load', async function() {
  const isAdmin = await checkAdminLogin();
  if (isAdmin) {
    document.querySelectorAll('.admin-only').forEach(el => {
      el.style.display = 'inline-block';
    });
  }
});
