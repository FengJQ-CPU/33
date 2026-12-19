let currentProduct = null;
let currentNum = 1;

function getQueryId() {
    const params = new URLSearchParams(window.location.search);
    return parseInt(params.get('id')) || 1;
}

function renderProduct() {
    const id = getQueryId();
    currentProduct = getProductById(id);
    if (!currentProduct) return;

    document.title = currentProduct.name + ' - 英伟装修材料';
    document.getElementById('detailName').innerText = currentProduct.name;
    document.getElementById('detailPrice').innerText = Number(currentProduct.price).toFixed(2);
    document.getElementById('detailImg').src = imgSrc(currentProduct.img);

    const specList = document.getElementById('detailSpecList');
    specList.innerHTML = '';
    const specs = [
        ['规格', currentProduct.spec],
        ['分类', currentProduct.category],
        ['搬运费', '¥' + currentProduct.carryFee + '/件'],
        ['运费', '¥' + currentProduct.shippingFee + '/件'],
        ['库存', '现货充足'],
        ['配送', '同城配送 搬运上楼']
    ];
    specs.forEach(s => {
        const li = document.createElement('li');
        li.innerHTML = '<span>' + s[0] + '</span><span>' + s[1] + '</span>';
        specList.appendChild(li);
    });

    const paramTable = document.getElementById('specTable');
    paramTable.innerHTML = '';
    currentProduct.params.forEach(row => {
        const tr = document.createElement('tr');
        tr.innerHTML = '<th>' + row[0] + '</th><td>' + row[1] + '</td>';
        paramTable.appendChild(tr);
    });

    document.getElementById('detailDesc').innerText = currentProduct.desc;

    // 管理员模式显示编辑按钮
    const editBtn = document.getElementById('detailEditBtn');
    if (editBtn) {
        editBtn.style.display = isAdminLogin() ? 'inline-block' : 'none';
    }
}

// 点击主图，全屏灯箱放大
function bindLightbox() {
    const box = document.getElementById('mainImgBox');
    const lightbox = document.getElementById('imgLightbox');
    const lightboxImg = document.getElementById('lightboxImg');
    const closeBtn = document.getElementById('lightboxClose');

    box.addEventListener('click', function() {
        lightboxImg.src = document.getElementById('detailImg').src;
        lightbox.classList.add('open');
    });

    const closeBox = function() {
        lightbox.classList.remove('open');
    };

    closeBtn.addEventListener('click', closeBox);
    lightbox.addEventListener('click', function(e) {
        if (e.target === lightbox) closeBox();
    });
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') closeBox();
    });
}

function changeNum(type) {
    if (type === 'add') {
        currentNum++;
    } else {
        if (currentNum > 1) currentNum--;
    }
    document.getElementById('numInput').value = currentNum;
}

function addDetailToCart() {
    let cart = JSON.parse(localStorage.getItem('yingwei_cart')) || [];
    const exist = cart.find(item => item.id === currentProduct.id);
    if (exist) {
        exist.num += currentNum;
    } else {
        cart.push({
            id: currentProduct.id,
            name: currentProduct.name,
            price: currentProduct.price,
            spec: currentProduct.spec,
            img: currentProduct.img,
            carryFee: currentProduct.carryFee,
            shippingFee: currentProduct.shippingFee,
            num: currentNum
        });
    }
    localStorage.setItem('yingwei_cart', JSON.stringify(cart));
    alert('已加入购物车，共 ' + currentNum + ' 件');
}

function editProductFromDetail() {
    openModal('编辑商品', [
        { key: 'name', label: '商品名称', value: currentProduct.name, required: true },
        { key: 'price', label: '价格（元）', value: currentProduct.price, required: true },
        { key: 'spec', label: '规格描述', value: currentProduct.spec },
        { key: 'carryFee', label: '搬运费（元/件）', value: currentProduct.carryFee, required: true },
        { key: 'shippingFee', label: '运费（元/件）', value: currentProduct.shippingFee, required: true }
    ], async function(data) {
        await saveProduct(Object.assign({}, currentProduct, data));
        await refreshProducts();
        renderProduct();
        alert('商品信息已保存');
    });
}

window.addEventListener('load', async function() {
    await initSession();
    await loadSiteConfig();
    await refreshProducts();
    renderProduct();
    bindLightbox();
});
