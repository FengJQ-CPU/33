// ========== 商品云端读写函数 ==========
// 获取全部商品
async function getProducts() {
  const { data, error } = await sbClient
    .from('products')
    .select('*')
    .order('id', { ascending: true });

  if (error) {
    console.error('读取商品失败：', error.message);
    return [];
  }
  return data;
}

// 添加单个商品
async function addProduct(product) {
  const { data, error } = await sbClient
    .from('products')
    .insert([product])
    .select();

  if (error) {
    alert('添加商品失败：' + error.message);
    throw error;
  }
  return data[0];
}

// 编辑商品
async function updateProduct(productId, productData) {
  const { data, error } = await sbClient
    .from('products')
    .update(productData)
    .eq('id', productId)
    .select();

  if (error) {
    alert('修改商品失败：' + error.message);
    throw error;
  }
  return data[0];
}

// 删除商品
async function deleteProduct(productId) {
  const { error } = await sbClient
    .from('products')
    .delete()
    .eq('id', productId);

  if (error) {
    alert('删除商品失败：' + error.message);
    throw error;
  }
}

// 上传商品图片并返回公开链接
async function uploadProductImage(file) {
  const fileName = Date.now() + '_' + file.name;

  const { error: uploadError } = await sbClient
    .storage
    .from('product-images')
    .upload(fileName, file);

  if (uploadError) {
    alert('图片上传失败：' + uploadError.message);
    throw uploadError;
  }

  const { data } = sbClient
    .storage
    .from('product-images')
    .getPublicUrl(fileName);

  return data.publicUrl;
}

// ========== 页面渲染逻辑 ==========
async function renderProducts() {
  const products = await getProducts();
  const list = document.getElementById('productList');
  if (!list) return;

  let html = '';
  products.forEach(item => {
    html += `
    <div class="product-card">
      <div class="product-img" onclick="openLightbox('${item.image || 'images/default.jpg'}')">
        <img src="${item.image || 'images/default.jpg'}" alt="${item.name}" loading="lazy">
      </div>
      <div class="product-info">
        <h3 class="product-name">${item.name}</h3>
        <p class="product-spec">${item.spec || ''}</p>
        <p class="product-price">¥${item.price.toFixed(2)}</p>
        <button class="add-cart-btn" onclick="addToCart(${item.id})">加入购物车</button>
        <button class="admin-only edit-btn" onclick="openEditModal(${item.id})" style="display:none;">编辑</button>
        <button class="admin-only delete-btn" onclick="handleDelete(${item.id})" style="display:none;">删除</button>
      </div>
    </div>`;
  });
  list.innerHTML = html;

  // 管理员显示编辑按钮
  const isAdmin = await checkAdminLogin();
  if (isAdmin) {
    document.querySelectorAll('.admin-only').forEach(el => {
      el.style.display = 'inline-block';
    });
  }
}

// 删除商品处理
async function handleDelete(id) {
  if (!confirm('确定删除该商品吗？')) return;
  await deleteProduct(id);
  await renderProducts();
}

// 页面加载渲染
window.addEventListener('load', async function() {
  await renderProducts();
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
