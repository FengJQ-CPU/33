// ========== 商品表字段映射（数据库蛇形 ↔ 前端驼峰） ==========
function rowToProduct(r) {
    return {
        id: r.id,
        name: r.name,
        price: Number(r.price) || 0,
        spec: r.spec || '',
        category: r.category || 'board',
        carryFee: Number(r.carry_fee) || 0,
        shippingFee: Number(r.shipping_fee) || 0,
        img: r.image || '',
        desc: r.description || '',
        params: r.params || []
    };
}

function productToRow(p) {
    // 仅提交 products 表真实存在的列（该表无 params 列，不能写入，否则报错）
    return {
        name: p.name,
        price: Number(p.price) || 0,
        spec: p.spec || '',
        category: p.category || 'board',
        carry_fee: Number(p.carryFee) || 0,
        shipping_fee: Number(p.shippingFee) || 0,
        image: p.img || '',
        description: p.desc || ''
    };
}

// ========== 商品云端读写 ==========
let _productCache = [];

async function refreshProducts() {
    if (!sbClient) { _productCache = []; return _productCache; }
    const { data, error } = await sbClient
        .from('products')
        .select('*')
        .order('id', { ascending: true });
    if (error) {
        console.error('读取商品失败：', error.message);
        _productCache = [];
    } else {
        _productCache = data.map(rowToProduct);
    }
    return _productCache;
}

function getProducts() {
    return _productCache;
}

function getProductById(id) {
    return _productCache.find(p => p.id === Number(id)) || _productCache[0];
}

async function saveProduct(data) {
    const row = productToRow({
        name: data.name,
        price: data.price,
        spec: data.spec,
        category: data.category,
        carryFee: data.carryFee,
        shippingFee: data.shippingFee,
        img: data.img,
        desc: data.desc,
        params: data.params || []
    });
    if (data.id) {
        const { data: updated, error } = await sbClient
            .from('products').update(row).eq('id', data.id).select();
        if (error) throw error;
        if (!updated || !updated.length) {
            throw new Error('没有商品被更新（可能是 RLS 写权限不足，或该商品不存在）');
        }
    } else {
        const { data: inserted, error } = await sbClient
            .from('products').insert([row]).select();
        if (error) throw error;
        if (!inserted || !inserted.length) {
            throw new Error('商品未被写入（可能是 RLS 新增权限不足）');
        }
    }
}

async function deleteProductById(id) {
    const { data: deleted, error } = await sbClient
        .from('products').delete().eq('id', id).select();
    if (error) throw error;
    if (!deleted || !deleted.length) {
        throw new Error('没有商品被删除（可能是 RLS 删除权限不足）');
    }
}

// ========== 列表渲染 ==========
async function renderProductList() {
    const grid = document.querySelector('.product-list-grid');
    if (!grid) return;
    const list = await refreshProducts();
    const admin = isAdminLogin();
    let html = '';

    list.forEach(p => {
        html +=
            '<div class="product-item" data-category="' + p.category + '">' +
            '<div class="product-item-img"><a href="product-detail.html?id=' + p.id + '"><img src="' + imgSrc(p.img) + '" alt="' + p.name + '"></a></div>' +
            '<div class="product-item-info">' +
            '<h4><a href="product-detail.html?id=' + p.id + '">' + p.name + '</a></h4>' +
            '<p class="spec">' + p.spec + '</p>' +
            '<p class="fee">搬运费 ¥' + p.carryFee + '　运费 ¥' + p.shippingFee + '</p>' +
            '<div class="product-item-bottom">' +
            '<span class="product-price">¥ ' + p.price + '</span>' +
            '<div class="item-btns">' +
            '<button class="add-cart-btn" onclick="addToCart(' + p.id + ')">加入购物车</button>' +
            (admin ? '<button class="admin-edit-btn" onclick="editProduct(' + p.id + ')">编辑</button>' : '') +
            (admin ? '<button class="admin-del-btn" onclick="deleteProduct(' + p.id + ')">删除</button>' : '') +
            '</div>' +
            '</div>' +
            '</div>' +
            '</div>';
    });
    if (!list.length) {
        grid.innerHTML = '<p style="grid-column:1/-1;padding:32px;text-align:center;color:#888;">暂无商品数据</p>';
        return;
    }
    grid.innerHTML = html;
}

// ========== 加入购物车（购物车保留本地） ==========
function addToCart(id) {
    const p = getProductById(id);
    if (!p) return;
    let cart = JSON.parse(localStorage.getItem('yingwei_cart')) || [];
    const exist = cart.find(item => item.id === id);
    if (exist) {
        exist.num++;
    } else {
        cart.push({ id: p.id, name: p.name, price: p.price, spec: p.spec, img: p.img, carryFee: p.carryFee, shippingFee: p.shippingFee, num: 1 });
    }
    localStorage.setItem('yingwei_cart', JSON.stringify(cart));
    alert('已加入购物车');
}

// ========== 管理员编辑商品 ==========
function editProduct(id) {
    const p = getProductById(id);
    openModal('编辑商品', [
        { key: 'name', label: '商品名称', value: p.name, required: true },
        { key: 'price', label: '价格（元）', value: p.price, required: true },
        { key: 'spec', label: '规格描述', value: p.spec },
        { key: 'carryFee', label: '搬运费（元/件）', value: p.carryFee, required: true },
        { key: 'shippingFee', label: '运费（元/件）', value: p.shippingFee, required: true },
        { key: 'img', label: '商品图片（上传后保留原图）', type: 'file', value: p.img },
        { key: 'desc', label: '商品描述', multi: true, value: p.desc }
    ], async function(data) {
        await saveProduct(Object.assign({}, p, data));
        await renderProductList();
        alert('商品信息已保存');
    });
}

// ========== 分类与图片选项 ==========
const CATEGORY_OPTIONS = [
    { value: 'board', label: '板材系列' },
    { value: 'tile', label: '瓷砖系列' },
    { value: 'water', label: '水电材料' },
    { value: 'cement', label: '水泥砂石' },
    { value: 'paint', label: '油漆涂料' }
];

// ========== 添加产品 ==========
function addProduct() {
    openModal('添加产品', [
        { key: 'name', label: '商品名称', required: true, placeholder: '如：实木多层板' },
        { key: 'price', label: '价格（元）', required: true, placeholder: '如：158' },
        { key: 'spec', label: '规格描述', placeholder: '如：1220*2440*18mm' },
        { key: 'category', label: '产品分类', options: CATEGORY_OPTIONS, value: 'board' },
        { key: 'carryFee', label: '搬运费（元/件）', required: true, value: 15 },
        { key: 'shippingFee', label: '运费（元/件）', required: true, value: 30 },
        { key: 'img', label: '商品图片（上传本地图片）', type: 'file', value: 'board.jpg' },
        { key: 'desc', label: '商品描述', multi: true, placeholder: '简要介绍商品特点、适用场景' }
    ], async function(data) {
        await saveProduct(data);
        await renderProductList();
        alert('产品已添加');
    });
}

// ========== 删除产品 ==========
async function deleteProduct(id) {
    if (!confirm('确定删除该产品吗？')) return;
    try {
        await deleteProductById(id);
        await renderProductList();
    } catch (e) {
        alert('删除失败：' + (e.message || e) + '\n若为权限/RLS 提示，请执行随包提供的权限修复 SQL。');
    }
}

// ========== 分类筛选 ==========
function bindCategoryFilter() {
    const categoryItems = document.querySelectorAll('.category-list li');
    if (!categoryItems.length) return;

    categoryItems.forEach(item => {
        item.addEventListener('click', function() {
            categoryItems.forEach(i => i.classList.remove('active'));
            this.classList.add('active');
            const category = this.getAttribute('data-category');
            document.querySelectorAll('.product-item').forEach(product => {
                if (category === 'all' || product.getAttribute('data-category') === category) {
                    product.style.display = 'block';
                } else {
                    product.style.display = 'none';
                }
            });
        });
    });
}

document.addEventListener('DOMContentLoaded', async function() {
    // 每一步独立容错：登录态或站点配置请求失败，都不能阻断商品列表渲染
    try { await initSession(); } catch (e) { console.error('恢复登录态失败：', e); }
    try { await loadSiteConfig(); } catch (e) { console.error('读取站点配置失败：', e); }
    try {
        await renderProductList();
    } catch (e) {
        console.error('渲染商品列表失败：', e);
        const grid = document.querySelector('.product-list-grid');
        if (grid) grid.innerHTML = '<p style="grid-column:1/-1;padding:24px;color:#e53935;">商品加载失败，请刷新重试。</p>';
    }
    try { bindCategoryFilter(); } catch (e) { console.error(e); }
    const addBtn = document.getElementById('addProductBtn');
    if (addBtn) addBtn.style.display = isAdminLogin() ? 'inline-block' : 'none';
});
