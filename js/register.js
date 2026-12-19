document.getElementById('registerForm').addEventListener('submit', function(e) {
    e.preventDefault();
    let isValid = true;

    const phone = document.getElementById('phone').value.trim();
    const phoneReg = /^1[3-9]\d{9}$/;
    if (!phone) {
        document.getElementById('phoneTip').innerText = '请输入手机号';
        isValid = false;
    } else if (!phoneReg.test(phone)) {
        document.getElementById('phoneTip').innerText = '手机号格式不正确';
        isValid = false;
    } else {
        document.getElementById('phoneTip').innerText = '';
    }

    const password = document.getElementById('password').value;
    if (!password) {
        document.getElementById('pwdTip').innerText = '请输入密码';
        isValid = false;
    } else if (password.length < 6 || password.length > 16) {
        document.getElementById('pwdTip').innerText = '密码长度为6-16位';
        isValid = false;
    } else {
        document.getElementById('pwdTip').innerText = '';
    }

    const rePwd = document.getElementById('rePassword').value;
    if (!rePwd) {
        document.getElementById('rePwdTip').innerText = '请确认密码';
        isValid = false;
    } else if (rePwd !== password) {
        document.getElementById('rePwdTip').innerText = '两次密码输入不一致';
        isValid = false;
    } else {
        document.getElementById('rePwdTip').innerText = '';
    }

    if (!isValid) return;

    const users = JSON.parse(localStorage.getItem('yingwei_users')) || [];
    if (users.find(u => u.phone === phone)) {
        document.getElementById('phoneTip').innerText = '该手机号已注册';
        return;
    }

    users.push({ phone: phone, password: password });
    localStorage.setItem('yingwei_users', JSON.stringify(users));
    alert('注册成功！请登录');
    window.location.href = 'login.html';
});
