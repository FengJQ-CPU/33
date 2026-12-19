// ========== 配置项：填入你的Supabase信息 ==========
const SUPABASE_URL = 'https://jhqugxfcvnjrshrewhff.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_CIr2naTKlCIcV7OMoC9-ig_eZrfnrPI';
// ==================================================

// 初始化Supabase客户端
let sbClient;
try {
  sbClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
      persistSession: true,
      storage: localStorage,
      autoRefreshToken: true
    }
  });
} catch (e) {
  // 浏览器拦截存储时，降级使用内存模式
  sbClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false }
  });
}


// ========== 网站配置云端读写 ==========
async function getSiteConfig() {
  const { data, error } = await sbClient
    .from('site_config')
    .select('content')
    .eq('id', 1)
    .single();

  if (error) {
    console.error('读取配置失败：', error.message);
    return {};
  }
  return data.content;
}

async function updateSiteConfig(content) {
  const { error } = await sbClient
    .from('site_config')
    .update({ 
      content: content,
      updated_at: new Date()
    })
    .eq('id', 1);

  if (error) {
    alert('保存配置失败：' + error.message);
    throw error;
  }
}

// ========== 管理员登录鉴权 ==========
// 获取当前登录状态
async function checkAdminLogin() {
  const { data } = await sbClient.auth.getSession();
  return data.session ? true : false;
}

// 管理员登录
async function adminLogin(email, password) {
  const { data, error } = await sbClient.auth.signInWithPassword({
    email: email,
    password: password
  });

  if (error) {
    alert('登录失败：' + error.message);
    return false;
  }
  return true;
}

// 管理员退出登录（已修复路径）
async function adminLogout() {
  await sbClient.auth.signOut();
  location.href = '../index.html';
}

// 页面加载时，自动判断并显示管理员专属元素
window.addEventListener('load', async function() {
  const isAdmin = await checkAdminLogin();
  if (isAdmin) {
    document.querySelectorAll('.admin-only').forEach(el => {
      el.style.display = 'inline-block';
    });
  }
});
