document.getElementById('loginForm').addEventListener('submit', function(e) {
    e.preventDefault();
    let isValid = true;

    const username = document.getElementById('phone').value.trim();
    if (!username) {
        document.getElementById('phoneTip').innerText = '请输入账号/手机号';
        isValid = false;
    } else {
        document.getElementById('phoneTip').innerText = '';
    }

    const password = document.getElementById('password').value;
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

    // 校验管理员账号
    const admin = JSON.parse(localStorage.getItem('yingwei_admin'));
    if (admin && username === admin.username && password === admin.password) {
        localStorage.setItem('yingwei_isAdmin', 'true');
        localStorage.setItem('yingwei_loginUser', '管理员');
        alert('管理员登录成功！');
        window.location.href = '../index.html';
        return;
    }

    // 校验普通注册用户
    const users = JSON.parse(localStorage.getItem('yingwei_users')) || [];
    const user = users.find(u => u.phone === username && u.password === password);
    if (user) {
        localStorage.setItem('yingwei_isAdmin', 'false');
        localStorage.setItem('yingwei_loginUser', username);
        alert('登录成功！');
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
