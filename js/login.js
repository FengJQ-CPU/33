// 登录处理：管理员走 Supabase Auth，普通访客保留本地校验
document.getElementById('loginForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    let isValid = true;

    const username = document.getElementById('phone').value.trim();
    const password = document.getElementById('password').value;

    if (!username) {
        document.getElementById('phoneTip').innerText = '请输入账号/手机号';
        isValid = false;
    } else {
        document.getElementById('phoneTip').innerText = '';
    }

    if (!password) {
        document.getElementById('pwdTip').innerText = '请输入密码';
        isValid = false;
    } else if (password.length < 6) {
        document.getElementById('pwdTip').innerText = '密码长度不能少于6位';
        isValid = false;
    } else {
        document.getElementById('pwdTip').innerText = '';
    }

    if (!isValid) return;

    // 1. 先尝试作为管理员登录 Supabase Auth（账号为邮箱）
    if (sbClient) {
        const { data, error } = await sbClient.auth.signInWithPassword({ email: username, password });
        if (!error && data.session) {
            _isAdmin = true;
            sessionStorage.setItem('yingwei_loginUser', JSON.stringify({ username: username, role: 'admin' }));
            alert('管理员登录成功');
            window.location.href = 'admin-order.html';
            return;
        }
    }

    // 2. 普通访客本地校验（本轮保留本地）
    const users = JSON.parse(localStorage.getItem('yingwei_users')) || [];
    const user = users.find(u => u.phone === username && u.password === password);
    if (user) {
        sessionStorage.setItem('yingwei_loginUser', JSON.stringify(user));
        alert('登录成功');
        window.location.href = '../index.html';
    } else {
        document.getElementById('pwdTip').innerText = '账号或密码错误';
    }
});

document.getElementById('phone').addEventListener('blur', function() {
    if (!this.value.trim()) {
        document.getElementById('phoneTip').innerText = '请输入账号/手机号';
    } else {
        document.getElementById('phoneTip').innerText = '';
    }
});

document.getElementById('password').addEventListener('blur', function() {
    if (!this.value) {
        document.getElementById('pwdTip').innerText = '请输入密码';
    } else if (this.value.length < 6) {
        document.getElementById('pwdTip').innerText = '密码长度不能少于6位';
    } else {
        document.getElementById('pwdTip').innerText = '';
    }
});
