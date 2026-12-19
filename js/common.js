// ========== 已填入你的Supabase信息 ==========
const SUPABASE_URL = 'https://jhqugxfcvnjrshrewhff.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_CIr2naTKlCIcV7OMoC9-ig_eZrfnrPI';
// ==================================================

// 全局唯一客户端实例
let sbClient;

// 初始化Supabase客户端
(function initSupabase() {
  if (!window.supabase) {
    console.error('错误：supabase.js 未加载');
    return;
  }

  sbClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
      persistSession: true,
      storage: localStorage,
      autoRefreshToken: true,
      detectSessionInUrl: false
    }
  });

  // 监听登录状态变化，自动同步UI
  sbClient.auth.onAuthStateChange(() => {
    if (document.readyState === 'complete') {
      refreshAdminUI();
    }
  });
})();

// ========== 网站配置云端读写 ==========
async function getSiteConfig() {
  if (!sbClient) return {};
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
  if (!sbClient) return;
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
async function checkAdminLogin() {
  if (!sbClient) return false;
  const { data } = await sbClient.auth.getSession();
  return data.session ? true : false;
}

async function adminLogin(email, password) {
  if (!sbClient) {
    alert('客户端未初始化');
    return false;
  }
  const { error } = await sbClient.auth.signInWithPassword({
    email: email,
    password: password
  });

  if (error) {
    alert('登录失败：' + error.message);
    return false;
  }
  return true;
}

async function adminLogout() {
  if (!sbClient) return;
  await sbClient.auth.signOut();
  location.href = '../index.html';
}

// ========== 管理员UI刷新 ==========
async function refreshAdminUI() {
  const isAdmin = await checkAdminLogin();
  const adminElements = document.querySelectorAll('.admin-only');
  adminElements.forEach(el => {
    el.style.display = isAdmin ? 'inline-block' : 'none';
  });
}

// 页面加载完成自动执行
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', refreshAdminUI);
} else {
  refreshAdminUI();
}
