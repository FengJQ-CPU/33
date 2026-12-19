const DEFAULT_PRODUCTS = [
    {
        id: 1,
        name: '环保生态板 17mm',
        price: 128,
        spec: '1220*2440*17mm E0级',
        category: 'board',
        carryFee: 18,
        shippingFee: 30,
        img: 'board.jpg',
        desc: '采用优质原木纤维压制，E0级环保标准，甲醛释放量低，板面平整不易变形，适用于衣柜、橱柜、背景墙等家装柜体制作。',
        params: [
            ['产品规格', '1220*2440*17mm'],
            ['环保等级', 'E0级'],
            ['板材类型', '生态免漆板'],
            ['适用场景', '衣柜、橱柜、鞋柜、背景墙'],
            ['产地', '广东佛山']
        ]
    },
    {
        id: 2,
        name: '泰山石膏板 9.5mm',
        price: 32,
        spec: '1200*2400*9.5mm',
        category: 'board',
        carryFee: 12,
        shippingFee: 30,
        img: 'gypsum.jpg',
        desc: '纸面石膏板，质地轻便，防火隔音性能良好，表面平整，便于腻子与乳胶漆施工，广泛用于吊顶、隔墙造型。',
        params: [
            ['产品规格', '1200*2400*9.5mm'],
            ['板材类型', '普通纸面石膏板'],
            ['适用场景', '吊顶、隔墙、造型墙'],
            ['防火等级', 'B1级'],
            ['产地', '山东泰山']
        ]
    },
    {
        id: 3,
        name: '通体抛光砖 800*800',
        price: 56,
        spec: '800*800mm 防滑耐磨',
        category: 'tile',
        carryFee: 15,
        shippingFee: 30,
        img: 'tile.jpg',
        desc: '通体大理石纹理，砖体致密耐磨，防滑抗污，脚感舒适，适用于客厅、卧室、走廊等地面铺贴。',
        params: [
            ['产品规格', '800*800mm'],
            ['表面工艺', '抛光通体'],
            ['防滑等级', 'R10'],
            ['适用场景', '客厅、卧室、过道'],
            ['吸水率', '≤0.5%']
        ]
    },
    {
        id: 4,
        name: 'PPR热水管 20mm',
        price: 12,
        spec: '4分 20*2.8mm 壁厚',
        category: 'water',
        carryFee: 10,
        shippingFee: 30,
        img: 'pipe.jpg',
        desc: '优质PPR原料，耐高温高压，管壁光滑水流顺畅，热熔连接不渗漏，使用寿命长，用于家装冷热水管路。',
        params: [
            ['管径', '20mm（4分）'],
            ['壁厚', '2.8mm'],
            ['管材类型', 'PPR热水管'],
            ['公称压力', '2.0MPa'],
            ['适用水温', '≤95℃']
        ]
    },
    {
        id: 5,
        name: '海螺水泥 P.O 42.5',
        price: 28,
        spec: '50kg/袋 普通硅酸盐',
        category: 'cement',
        carryFee: 18,
        shippingFee: 30,
        img: 'cement.jpg',
        desc: '普通硅酸盐水泥，凝结硬化快，强度稳定，适用于砌墙、抹灰、贴砖找平、地坪等基础工程。',
        params: [
            ['产品规格', '50kg/袋'],
            ['水泥标号', 'P.O 42.5'],
            ['类型', '普通硅酸盐水泥'],
            ['适用场景', '砌墙、抹灰、贴砖、地坪'],
            ['产地', '广东']
        ]
    },
    {
        id: 6,
        name: '内墙环保乳胶漆 18L',
        price: 298,
        spec: '18L/桶 净味防霉',
        category: 'paint',
        carryFee: 12,
        shippingFee: 30,
        img: 'paint.jpg',
        desc: '净味配方，遮盖力强，墙面细腻均匀，具备防霉抗碱功能，涂刷施工方便，适用于室内墙面顶面翻新。',
        params: [
            ['产品规格', '18L/桶'],
            ['涂料类型', '内墙乳胶漆'],
            ['功能', '净味、防霉、抗碱'],
            ['涂布率', '约10-12㎡/遍'],
            ['适用场景', '室内墙面、顶面']
        ]
    }
];

// ========== 商品数据读写（localStorage 持久化） ==========
function getProducts() {
    let list = JSON.parse(localStorage.getItem('yingwei_products'));
    if (!list || !list.length) {
        list = DEFAULT_PRODUCTS.map(p => Object.assign({}, p));
        localStorage.setItem('yingwei_products', JSON.stringify(list));
    }
    return list;
}

function saveProducts(list) {
    localStorage.setItem('yingwei_products', JSON.stringify(list));
}

function getProductById(id) {
    return getProducts().find(p => p.id === id) || getProducts()[0];
}

function updateProduct(id, fields) {
    const list = getProducts();
    const item = list.find(p => p.id === id);
    if (!item) return;
    if (fields.name !== undefined) item.name = fields.name;
    if (fields.price !== undefined) item.price = Number(fields.price) || item.price;
    if (fields.spec !== undefined) item.spec = fields.spec;
    if (fields.carryFee !== undefined) item.carryFee = Number(fields.carryFee) || 0;
    if (fields.shippingFee !== undefined) item.shippingFee = Number(fields.shippingFee) || 0;
    if (fields.img !== undefined) item.img = fields.img;
    saveProducts(list);
}

// ========== 列表渲染 ==========
function renderProductList() {
    const grid = document.querySelector('.product-list-grid');
    if (!grid) return;
    const list = getProducts();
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
    grid.innerHTML = html;
}

// ========== 加入购物车 ==========
function addToCart(id) {
    const p = getProductById(id);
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
        { key: 'img', label: '商品图片（上传本地图片，不上传保留原图）', type: 'file', value: p.img },
        { key: 'desc', label: '商品描述', multi: true, value: p.desc }
    ], function(data) {
        updateProduct(id, data);
        renderProductList();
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
        { key: 'img', label: '商品图片（上传本地图片，不上传用占位图）', type: 'file', value: 'board.jpg' },
        { key: 'desc', label: '商品描述', multi: true, placeholder: '简要介绍商品特点、适用场景' }
    ], function(data) {
        const list = getProducts();
        const nextId = list.length ? Math.max.apply(null, list.map(p => p.id)) + 1 : 1;
        const newProduct = {
            id: nextId,
            name: data.name,
            price: Number(data.price) || 0,
            spec: data.spec,
            category: data.category,
            carryFee: Number(data.carryFee) || 0,
            shippingFee: Number(data.shippingFee) || 0,
            img: data.img,
            desc: data.desc,
            params: []
        };
        list.push(newProduct);
        saveProducts(list);
        renderProductList();
        alert('产品已添加');
    });
}

// ========== 删除产品 ==========
function deleteProduct(id) {
    if (!confirm('确定删除该产品吗？')) return;
    let list = getProducts();
    list = list.filter(p => p.id !== id);
    saveProducts(list);
    renderProductList();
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

document.addEventListener('DOMContentLoaded', function() {
    renderProductList();
    bindCategoryFilter();
    const addBtn = document.getElementById('addProductBtn');
    if (addBtn) addBtn.style.display = isAdminLogin() ? 'inline-block' : 'none';
});
