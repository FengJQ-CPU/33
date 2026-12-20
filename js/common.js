// ========== Supabase 云端配置（已填入你的项目信息） ==========
const SUPABASE_URL = 'https://jhqugxfcvnjrshrewhff.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_CIr2naTKlCIcV7OMoC9-ig_eZrfnrPI';

// 登录态使用 sessionStorage：同一标签页内切页/刷新保持登录，关闭浏览器或标签后需重新登录
const sessionAuthStorage = {
    getItem: function (key) {
        try { return window.sessionStorage.getItem(key); } catch (e) { return null; }
    },
    setItem: function (key, value) {
        try { window.sessionStorage.setItem(key, value); } catch (e) {}
    },
    removeItem: function (key) {
        try { window.sessionStorage.removeItem(key); } catch (e) {}
    }
};

// 清理旧版本写在 localStorage 的长期登录态，避免关闭浏览器后仍自动是管理员
(function clearLegacyLoginStorage() {
    try {
        const deadKeys = [];
        for (let i = 0; i < window.localStorage.length; i++) {
            const k = window.localStorage.key(i);
            if (k && (k.indexOf('-auth-token') > -1 ||
                k === 'yingwei_loginUser' ||
                k === 'yingwei_isAdmin' ||
                k === 'yingwei_admin')) {
                deadKeys.push(k);
            }
        }
        deadKeys.forEach(function (k) { window.localStorage.removeItem(k); });
    } catch (e) {}
})();

let sbClient = null;
if (window.supabase && SUPABASE_URL && SUPABASE_ANON_KEY) {
    sbClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        auth: {
            persistSession: true,
            storage: sessionAuthStorage,
            autoRefreshToken: true,
            detectSessionInUrl: false
        }
    });
    window.sbClient = sbClient;
} else {
    console.error('Supabase SDK 未加载或密钥缺失，登录与商品功能不可用');
}

// ========== 公共方法 ==========
function getCartCount() {
    const cart = JSON.parse(localStorage.getItem('yingwei_cart')) || [];
    let count = 0;
    cart.forEach(item => {
        count += item.num;
    });
    return count;
}

// ========== 管理员账号（Supabase Auth） ==========
let _isAdmin = false;
let _adminEmail = '';

// 页面加载时拉取登录会话，结果缓存到 _isAdmin
// 用同一个 Promise 防止多个脚本并发初始化；首次为空时等待令牌恢复/刷新后重试，避免跨页瞬间误判掉线
let _sessionPromise = null;
function initSession() {
    if (_sessionPromise) return _sessionPromise;
    _sessionPromise = (async function () {
        if (!sbClient) return false;

        const apply = function (session) {
            _isAdmin = !!(session);
            _adminEmail = (session && session.user && session.user.email) || '';
        };

        // 监听登录/登出/令牌刷新，自动同步管理员状态
        sbClient.auth.onAuthStateChange((event, session) => {
            apply(session);
            if (document.readyState === 'complete') {
                try { renderAdminNav(); } catch (e) {}
                try { bindEditable(); } catch (e) {}
            }
        });

        let first = null;
        try {
            const r1 = await sbClient.auth.getSession();
            first = r1.data.session;
        } catch (e) { console.error('首次获取会话失败：', e); }

        if (first) { apply(first); return true; }

        // 首次为空：可能正在从本地恢复或刷新令牌，等待最多 1.5 秒
        await new Promise(function (resolve) {
            let done = false;
            const finish = function () { if (!done) { done = true; resolve(); } };
            const timer = setTimeout(finish, 1500);
            const { data: sub } = sbClient.auth.onAuthStateChange(function (ev, session) {
                if (session) { clearTimeout(timer); finish(); }
            });
        });

        if (_isAdmin) return true;

        // 再主动取一次
        try {
            const r2 = await sbClient.auth.getSession();
            apply(r2.data.session);
        } catch (e) { console.error('重试获取会话失败：', e); }

        return _isAdmin;
    })();
    return _sessionPromise;
}

function isAdminLogin() {
    return _isAdmin;
}

function getAdmin() {
    return { username: _adminEmail || '管理员' };
}

// 普通登录用户的显示名（登录标记存 sessionStorage，关闭浏览器即失效）
function getLoginDisplayName() {
    try {
        const raw = window.sessionStorage.getItem('yingwei_loginUser');
        if (!raw) return '';
        const u = JSON.parse(raw);
        return (u && (u.username || u.phone)) || '';
    } catch (e) {
        return '';
    }
}

// 账号在 Supabase Authentication 后台管理，前端不再本地保存密码
function saveAdmin(admin) {
    // 云端版留空：如需修改邮箱/密码，在 Supabase 后台操作
}

// 返回首页地址：自动适配根目录页面与 pages 子目录页面，避免退出后 404
function homeUrl() {
    return location.pathname.indexOf('/pages/') > -1 ? '../index.html' : 'index.html';
}

// 清除 localStorage / sessionStorage 中的全部登录标记（不影响购物车、注册账号）
function clearLoginStorage() {
    try {
        [window.localStorage, window.sessionStorage].forEach(function (store) {
            const removeKeys = [];
            for (let i = 0; i < store.length; i++) {
                const k = store.key(i);
                if (k && (k.indexOf('-auth-token') > -1 || k === 'yingwei_loginUser' ||
                    k === 'yingwei_isAdmin' || k === 'yingwei_admin')) {
                    removeKeys.push(k);
                }
            }
            removeKeys.forEach(function (k) { store.removeItem(k); });
        });
    } catch (e) {}
}

// 同步退出：点击瞬间清除本地登录态并跳转，不等待网络，保证按钮一定有响应
function logout() {
    _isAdmin = false;
    _adminEmail = '';

    // 立即清除会话与旧版登录标记
    clearLoginStorage();

    // 异步通知服务端作废（不等待、不阻塞跳转；即使请求被页面卸载中断也不影响退出）
    try { if (sbClient && sbClient.auth) { sbClient.auth.signOut({ scope: 'local' }).catch(function () {}); } } catch (e) {}

    window.location.href = homeUrl();
}

function pagePrefix() {
    return location.pathname.indexOf('/pages/') > -1 ? '' : 'pages/';
}

function renderAdminNav() {
    const navRight = document.querySelector('.nav-right');
    if (!navRight) return;
    const pre = pagePrefix();
    let html = '';

    if (isAdminLogin()) {
        html = '<a href="' + pre + 'admin-order.html" style="color:#165DFF;font-weight:bold;">订单管理</a>' +
            '<span class="admin-tag">管理员模式</span>' +
            '<a href="javascript:logout()">退出登录</a>' +
            '<a href="' + pre + 'cart.html" class="cart-btn">购物车</a>';
    } else {
        const displayName = getLoginDisplayName();
        if (displayName) {
            html = '<span>欢迎：' + displayName + '</span>' +
                '<a href="javascript:logout()" style="color:#666;">退出</a>' +
                '<a href="' + pre + 'cart.html" class="cart-btn">购物车</a>';
        } else {
            html = '<a href="' + pre + 'login.html">登录/注册</a>' +
                '<a href="' + pre + 'cart.html" class="cart-btn">购物车</a>';
        }
    }
    navRight.innerHTML = html;
}

// ========== 全站文字内容配置（localStorage 持久化） ==========
const DEFAULT_CONTENT = {
    logo: '英伟装修材料搬运',
    navHome: '首页',
    navProducts: '产品中心',
    navAbout: '关于我们',
    navNews: '行业资讯',
    navContact: '联系我们',

    bannerTitle: '一站式装修材料供应 + 搬运上楼',
    bannerSub: '省心省力，装修材料一站配齐，直接送到家',
    bannerBtn: '立即选购',

    aboutTitle: '关于英伟',
    intro: '英伟装修材料搬运服务部专注于家装建材供应与搬运服务，主营板材、瓷砖、水电材料、油漆涂料、水泥砂石等全品类装修材料，提供「材料销售+同城配送+搬运上楼」一体化服务，解决装修业主材料搬运难题，让装修更省心、更省力。',

    productsTitle: '主营产品',
    homeCat1: '环保板材系列', homeCat1Desc: '生态板、多层板、石膏板、木工板', homeCat1Price: '¥ 68 起/张',
    homeCat2: '瓷砖地砖系列', homeCat2Desc: '抛光砖、仿古砖、墙砖、地板砖', homeCat2Price: '¥ 35 起/片',
    homeCat3: '水电材料系列', homeCat3Desc: '水管、电线、开关插座、线管', homeCat3Price: '¥ 12 起/米',
    homeCat4: '水泥砂石系列', homeCat4Desc: '水泥、沙子、红砖、石子', homeCat4Price: '¥ 25 起/袋',

    advTitle: '我们的优势',
    adv1Title: '品类齐全', adv1Desc: '全品类装修材料一站购齐，不用东奔西跑',
    adv2Title: '价格透明', adv2Desc: '明码标价，无隐形消费，批量采购更优惠',
    adv3Title: '搬运上楼', adv3Desc: '专业团队搬运上楼，无需自己动手',
    adv4Title: '同城速达', adv4Desc: '当日下单，次日配送，急单可当天送达',

    footerCompany: '英伟装修材料搬运服务部',
    footerSlogan: '一站式装修材料供应服务商',
    footerPhone: '服务热线：138-XXXX-XXXX',
    footerScope1: '全品类装修材料销售',
    footerScope2: '同城配送 搬运上楼',
    footerScope3: '工程批量供货',
    footerAddress: '深圳市南山区建材市场A区12号',

    catSideTitle: '产品分类',
    catAll: '全部产品',
    catBoard: '板材系列',
    catTile: '瓷砖系列',
    catWater: '水电材料',
    catCement: '水泥砂石',
    catPaint: '油漆涂料',

    detailTitle: '商品详情与规格参数',
    svc1: '支持同城配送，专业团队搬运上楼，无隐形搬运费',
    svc2: '商品现货充足，下单后次日内安排配送',
    svc3: '批量采购可联系门店洽谈工程供货价',
    svc4: '如收到商品有破损、规格不符，可凭订单联系售后处理',

    cartTitle: '我的购物车',
    carryTitle: '搬运设置',
    addrTitle: '收货信息',
    loginTitle: '用户登录',
    registerTitle: '用户注册',
    orderTitle: '订单管理',

    aboutP1: '英伟装修材料搬运服务部是一家专注于家装建材供应与配套搬运服务的本地服务商，扎根深圳，服务全深圳及周边区域。我们致力于解决装修业主"买材料跑断腿、搬材料累弯腰"的痛点，打造「一站式选材+同城配送+搬运上楼」的完整服务链条。',
    aboutBizTitle: '我们的业务',
    aboutP2: '公司主营环保板材、瓷砖地砖、水电材料、油漆涂料、水泥砂石等全品类装修材料，与多家知名品牌厂商建立长期合作，保证产品品质与价格优势。同时配备专业搬运团队与配送车辆，可提供袋装材料上楼、板材搬运、瓷砖配送等专项服务。',
    aboutIdeaTitle: '我们的理念',
    aboutP3: '秉承"诚信经营、服务至上"的理念，我们坚持明码标价、无隐形消费，用心服务每一位客户。无论是家庭装修、工装项目还是局部改造，我们都能提供适配的材料方案与高效的配送搬运服务。',
    contactTitle: '联系我们',
    contactTime: '营业时间：周一至周日 8:00 - 19:00',
    contactRange: '配送范围：深圳全市及周边镇区，偏远区域请提前咨询',
    aboutAddress: '门店地址：深圳市南山区建材市场A区12号',

    newsTitle: '行业调研与业务优化',
    newsH1: '一、装修建材行业现状调研',
    newsP1: '近年来，随着城镇化进程推进与存量房翻新需求增长，我国家装建材市场持续扩大。数据显示，2025年国内装修建材市场整体规模突破5.2万亿元，其中民用散客装修占比超过60%。',
    newsData: '1. 同城建材配送需求年增速达18%，远超传统建材批发增速\n2. 72%的装修业主认为"材料搬运麻烦"是装修中的主要痛点\n3. 深圳地区家装单均材料搬运成本约300-800元，市场缺口明显\n4. 中小建材商家数字化率不足30%，线上下单能力普遍缺失',
    newsH2: '二、行业痛点分析',
    newsP2: '传统建材市场存在明显痛点：消费者需要跑多个市场对比选购，耗时费力；材料运输与上楼分离，额外找搬运工成本高、对接麻烦；中小商家缺乏线上渠道，只能依赖线下客流，服务半径受限。',
    newsH3: '三、内部业务流程优化方案',
    newsOpt1: '1. 订单管理优化\n搭建线上订单系统，替代传统手工记账，实现订单从下单、配送到结算全流程可追溯，订单处理效率提升40%，错单漏单率大幅降低。',
    newsOpt2: '2. 配送路线优化\n按区域划分配送片区，集中同区域订单统一配送，优化行车路线，日均配送单量提升25%，单车配送成本降低18%。',
    newsOpt3: '3. 库存管理优化\n建立畅销品安全库存机制，根据销售数据动态调整备货量，既保证热门产品不缺货，又减少滞销品库存积压，资金周转率提升30%。',
    newsH4: '四、未来发展方向',
    newsP4: '未来将持续深化"建材+配送+搬运"一体化模式，逐步拓展工长合作渠道、推出会员体系，并向周边城市复制商业模式，打造区域内有影响力的建材服务品牌。'
};

function getSiteContent() {
    // 合并默认值，保证新增字段有值；已保存的文案来自云端 _siteConfig.siteContent
    return Object.assign({}, DEFAULT_CONTENT, (_siteConfig.siteContent || {}));
}

async function saveSiteContent(content) {
    _siteConfig.siteContent = Object.assign({}, content);
    await saveSiteConfig(_siteConfig);
}

// ========== 站点配置（计价参数 + 全站文字，云端 site_config 表） ==========
const DEFAULT_CONFIG = {
    elevatorExtraFee: 10,  // 无电梯（楼梯房）额外搬运加价（元），管理员可在前端修改
    siteContent: {}        // 全站可编辑文案，键对应 DEFAULT_CONTENT
};
let _siteConfig = Object.assign({}, DEFAULT_CONFIG);

// 页面加载时从云端读取配置到缓存
async function loadSiteConfig() {
    if (!sbClient) return;
    const { data, error } = await sbClient.from('site_config').select('content').eq('id', 1).single();
    if (!error && data && data.content) {
        _siteConfig = Object.assign({}, DEFAULT_CONFIG, data.content);
    }
}

function getSiteConfig() {
    return _siteConfig;
}

async function saveSiteConfig(cfg) {
    _siteConfig = Object.assign({}, DEFAULT_CONFIG, cfg);
    if (!sbClient) return;
    const { data, error } = await sbClient.from('site_config').upsert({
        id: 1,
        content: _siteConfig,
        updated_at: new Date()
    }).select();
    if (error) throw error;
    if (!data || !data.length) {
        throw new Error('数据库未允许写入 site_config（RLS 权限不足，更新 0 行）');
    }
}

// 把配置文字渲染到所有带 data-ckey 的元素
function renderSiteContent() {
    const content = getSiteContent();
    document.querySelectorAll('[data-ckey]').forEach(el => {
        const key = el.getAttribute('data-ckey');
        if (content[key] !== undefined) {
            el.innerText = content[key];
        }
    });
}

// 管理员模式下为可编辑元素挂编辑按钮
function bindEditable() {
    if (!isAdminLogin()) return;
    document.querySelectorAll('[data-ckey]').forEach(el => {
        if (el.querySelector(':scope > .admin-edit-btn')) return;
        el.classList.add('editable');
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'admin-edit-btn editable-inline';
        btn.innerText = '编辑';
        btn.onclick = function(e) {
            e.stopPropagation();
            e.preventDefault();
            openEditModal(el.getAttribute('data-ckey'), el);
        };
        el.appendChild(btn);
    });
}

function openEditModal(ckey) {
    const content = getSiteContent();
    const value = content[ckey] || '';
    const multi = value.indexOf('\n') > -1;

    openModal('编辑内容', [
        { key: 'text', label: '文字内容' + (multi ? '（换行用回车）' : ''), value: value, multi: multi }
    ], async function(data) {
        content[ckey] = data.text;
        await saveSiteContent(content);
        alert('内容已保存');
        location.reload();
    });
}

// 读取本地图片并压缩为 DataURL（避免大图撑爆本地存储）
function compressImage(file) {
    return new Promise(function(resolve) {
        const url = URL.createObjectURL(file);
        const img = new Image();
        img.onload = function() {
            const maxW = 800;
            const scale = Math.min(1, maxW / img.width);
            const w = Math.round(img.width * scale);
            const h = Math.round(img.height * scale);
            const canvas = document.createElement('canvas');
            canvas.width = w;
            canvas.height = h;
            canvas.getContext('2d').drawImage(img, 0, 0, w, h);
            resolve(canvas.toDataURL('image/jpeg', 0.82));
            URL.revokeObjectURL(url);
        };
        img.onerror = function() {
            URL.revokeObjectURL(url);
            resolve('');
        };
        img.src = url;
    });
}

// 商品图片地址：云端公网地址 / DataURL 直接使用，否则拼本地占位图目录
function imgSrc(img) {
    if (!img) return '../images/products/board.jpg';
    if (img.indexOf('http') === 0 || img.indexOf('data:') === 0) return img;
    return '../images/products/' + img;
}

// 上传商品图片到 Supabase Storage，返回公开访问地址
async function uploadProductImage(file) {
    if (!sbClient) return '';
    const fileName = Date.now() + '_' + file.name;
    const { error } = await sbClient.storage.from('product-images').upload(fileName, file);
    if (error) throw error;
    const { data } = sbClient.storage.from('product-images').getPublicUrl(fileName);
    return data.publicUrl;
}

// ========== 通用弹窗 ==========
function openModal(title, fields, onSave) {
    closeModal();
    const mask = document.createElement('div');
    mask.className = 'modal-mask';
    mask.id = 'adminModal';

    let inputsHtml = '';
    fields.forEach(f => {
        const fieldId = 'modal_' + f.key;
        if (f.options) {
            let optionsHtml = '';
            f.options.forEach(opt => {
                const sel = opt.value === f.value ? ' selected' : '';
                optionsHtml += '<option value="' + opt.value + '"' + sel + '>' + opt.label + '</option>';
            });
            inputsHtml +=
                '<div class="modal-field">' +
                '<label>' + f.label + '</label>' +
                '<select id="' + fieldId + '">' + optionsHtml + '</select>' +
                '</div>';
        } else if (f.type === 'file') {
            const preview = (f.value && f.value.indexOf('data:') === 0)
                ? '<img class="modal-img-preview" src="' + f.value + '" alt="图片预览">' : '';
            inputsHtml +=
                '<div class="modal-field">' +
                '<label>' + f.label + '</label>' +
                '<input type="file" id="' + fieldId + '" accept="image/*">' +
                preview +
                '</div>';
        } else if (f.multi) {
            inputsHtml +=
                '<div class="modal-field">' +
                '<label>' + f.label + '</label>' +
                '<textarea id="' + fieldId + '" rows="5">' + (f.value || '') + '</textarea>' +
                '</div>';
        } else {
            inputsHtml +=
                '<div class="modal-field">' +
                '<label>' + f.label + '</label>' +
                '<input type="text" id="' + fieldId + '" value="' + (f.value || '') + '" placeholder="' + (f.placeholder || '') + '">' +
                '</div>';
        }
    });

    mask.innerHTML =
        '<div class="modal-box">' +
        '<h3>' + title + '</h3>' +
        inputsHtml +
        '<div class="modal-btns">' +
        '<button class="btn-primary" id="modalSave">保存</button>' +
        '<button class="btn-orange" id="modalCancel">取消</button>' +
        '</div>' +
        '</div>';
    document.body.appendChild(mask);

    const saveBtn = document.getElementById('modalSave');
    document.getElementById('modalCancel').onclick = closeModal;
    saveBtn.onclick = async function() {
        const data = {};
        let valid = true;
        try {
            for (const f of fields) {
                const el = document.getElementById('modal_' + f.key);
                if (f.type === 'file') {
                    const file = el.files && el.files[0];
                    if (file) {
                        data[f.key] = sbClient ? await uploadProductImage(file) : await compressImage(file);
                    } else {
                        data[f.key] = f.value || '';
                    }
                } else {
                    const val = el.value.trim();
                    data[f.key] = val;
                    if (f.required && !val) valid = false;
                }
            }
        } catch (e) {
            alert('读取或上传图片失败：' + (e.message || e));
            return;
        }

        if (!valid) {
            alert('请填写必填项');
            return;
        }

        const oldText = saveBtn.innerText;
        saveBtn.disabled = true;
        saveBtn.innerText = '保存中…';
        try {
            if (onSave) await onSave(data);
            closeModal();
        } catch (e) {
            console.error('保存失败：', e);
            const msg = (e && e.message) ? e.message : String(e);
            alert('保存失败：' + msg + '\n\n若提示权限、RLS、row-level security 或更新后不生效，请在 Supabase 的 SQL Editor 执行随包提供的权限修复 SQL。');
            saveBtn.disabled = false;
            saveBtn.innerText = oldText;
        }
    };
}

function closeModal() {
    const old = document.getElementById('adminModal');
    if (old) old.remove();
}

// 页面加载初始化（先用默认内容同步渲染，云端配置与登录态就绪后再渲染一次）
window.addEventListener('load', async function() {
    try { renderAdminNav(); } catch (e) { console.error('渲染导航失败：', e); }
    try { renderSiteContent(); } catch (e) { console.error('渲染文案失败：', e); }

    try { await initSession(); } catch (e) { console.error('恢复登录态失败：', e); }
    try { await loadSiteConfig(); } catch (e) { console.error('读取站点配置失败：', e); }

    try { renderAdminNav(); } catch (e) { console.error('渲染导航失败：', e); }
    try { renderSiteContent(); } catch (e) { console.error('渲染文案失败：', e); }
    try { bindEditable(); } catch (e) { console.error('绑定编辑失败：', e); }
});
