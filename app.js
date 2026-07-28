// ==================== 绿意春风工作台 - 主应用逻辑 ====================

// ==================== 数据存储工具 ====================
const Storage = {
    get(key, defaultVal = null) {
        try {
            const data = localStorage.getItem(key);
            return data ? JSON.parse(data) : defaultVal;
        } catch {
            return defaultVal;
        }
    },
    set(key, value) {
        localStorage.setItem(key, JSON.stringify(value));
    },
    remove(key) {
        localStorage.removeItem(key);
    }
};

// ==================== 全局状态 ====================
let currentUser = Storage.get('lvyi_user');
let currentPage = 'task-entry';
let currentWeekOffset = 0;
let currentMonthOffset = 0;

// ==================== 初始化 ====================
document.addEventListener('DOMContentLoaded', () => {
    initAuth();
    initNavigation();
    initForms();
    initFilters();
    initDateInputs();
    if (currentUser) {
        showApp();
    }
});

// ==================== 认证模块 ====================
function initAuth() {
    // 标签切换
    document.querySelectorAll('.auth-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            const target = tab.dataset.tab;
            document.getElementById('loginForm').classList.toggle('hidden', target !== 'login');
            document.getElementById('registerForm').classList.toggle('hidden', target !== 'register');
        });
    });

    // 登录
    document.getElementById('loginForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const email = document.getElementById('loginEmail').value.trim();
        const password = document.getElementById('loginPassword').value;
        const users = Storage.get('lvyi_users', []);
        const user = users.find(u => u.email === email && u.password === password);
        if (user) {
            currentUser = user;
            Storage.set('lvyi_user', user);
            showToast('登录成功', 'success');
            showApp();
        } else {
            showToast('邮箱或密码错误', 'error');
        }
    });

    // 注册
    document.getElementById('registerForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const username = document.getElementById('regUsername').value.trim();
        const email = document.getElementById('regEmail').value.trim();
        const password = document.getElementById('regPassword').value;
        const users = Storage.get('lvyi_users', []);
        if (users.some(u => u.email === email)) {
            showToast('该邮箱已注册', 'error');
            return;
        }
        const newUser = { id: Date.now(), username, email, password, isVip: false, vipExpire: null };
        users.push(newUser);
        Storage.set('lvyi_users', users);
        currentUser = newUser;
        Storage.set('lvyi_user', newUser);
        showToast('注册成功', 'success');
        showApp();
    });
}

function showApp() {
    document.getElementById('authModal').classList.remove('active');
    document.getElementById('app').classList.remove('hidden');
    document.getElementById('currentUser').textContent = currentUser?.username || '用户';
    updateVipUI();
    loadAllData();
}

function logout() {
    currentUser = null;
    Storage.remove('lvyi_user');
    document.getElementById('app').classList.add('hidden');
    document.getElementById('authModal').classList.add('active');
    showToast('已退出登录', 'success');
}

function updateVipUI() {
    const btn = document.getElementById('upgradeBtn');
    if (currentUser?.isVip && new Date(currentUser.vipExpire) > new Date()) {
        btn.innerHTML = '<i class="fas fa-crown"></i> 会员有效期至 ' + formatDate(currentUser.vipExpire);
        btn.style.background = 'var(--success)';
        btn.style.color = 'white';
        btn.onclick = null;
    }
}

// ==================== 导航模块 ====================
function initNavigation() {
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const page = item.dataset.page;
            switchPage(page);
            if (window.innerWidth <= 768) {
                toggleSidebar();
            }
        });
    });
}

function switchPage(page) {
    currentPage = page;
    document.querySelectorAll('.nav-item').forEach(i => i.classList.remove('active'));
    document.querySelector(`.nav-item[data-page="${page}"]`)?.classList.add('active');
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.getElementById(page)?.classList.add('active');
    loadPageData(page);
}

function toggleSidebar() {
    document.getElementById('sidebar').classList.toggle('active');
    document.getElementById('overlay').classList.toggle('active');
}

function toggleUserMenu() {
    toggleSidebar();
}

// ==================== 页面数据加载 ====================
function loadAllData() {
    loadPageData('task-entry');
}

function loadPageData(page) {
    switch (page) {
        case 'task-entry': loadRecentTasks(); break;
        case 'daily-list': loadDailyTasks(); break;
        case 'customer-follow': loadCustomers(); break;
        case 'weekly-tasks': loadWeeklyTasks(); break;
        case 'monthly-tasks': loadMonthlyTasks(); break;
        case 'fitness-plan': loadFitnessPlan(); break;
        case 'study-plan': loadStudyPlan(); break;
    }
}

// ==================== 任务录入 ====================
function initForms() {
    document.getElementById('taskEntryForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const task = {
            id: Date.now(),
            name: document.getElementById('taskName').value.trim(),
            type: document.getElementById('taskType').value,
            priority: document.getElementById('taskPriority').value,
            deadline: document.getElementById('taskDeadline').value,
            desc: document.getElementById('taskDesc').value.trim(),
            completed: false,
            createdAt: new Date().toISOString()
        };
        const tasks = Storage.get('lvyi_tasks', []);
        tasks.push(task);
        Storage.set('lvyi_tasks', tasks);
        showToast('任务保存成功', 'success');
        e.target.reset();
        initDateInputs();
        loadRecentTasks();
    });

    document.getElementById('customerForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const customer = {
            id: Date.now(),
            name: document.getElementById('custName').value.trim(),
            company: document.getElementById('custCompany').value.trim(),
            phone: document.getElementById('custPhone').value.trim(),
            date: document.getElementById('custDate').value,
            content: document.getElementById('custContent').value.trim(),
            status: 'pending'
        };
        const customers = Storage.get('lvyi_customers', []);
        customers.push(customer);
        Storage.set('lvyi_customers', customers);
        showToast('客户添加成功', 'success');
        closeCustomerModal();
        loadCustomers();
    });

    document.getElementById('fitnessForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const plan = {
            id: Date.now(),
            name: document.getElementById('fitnessName').value.trim(),
            duration: parseInt(document.getElementById('fitnessDuration').value),
            type: document.getElementById('fitnessType').value,
            date: document.getElementById('fitnessDate').value,
            completed: false
        };
        const plans = Storage.get('lvyi_fitness', []);
        plans.push(plan);
        Storage.set('lvyi_fitness', plans);
        showToast('健身计划添加成功', 'success');
        closeFitnessModal();
        loadFitnessPlan();
    });

    document.getElementById('studyForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const plan = {
            id: Date.now(),
            name: document.getElementById('studyName').value.trim(),
            hours: parseFloat(document.getElementById('studyHours').value),
            category: document.getElementById('studyCategory').value,
            date: document.getElementById('studyDate').value,
            completed: false
        };
        const plans = Storage.get('lvyi_study', []);
        plans.push(plan);
        Storage.set('lvyi_study', plans);
        showToast('学习计划添加成功', 'success');
        closeStudyModal();
        loadStudyPlan();
    });
}

function initDateInputs() {
    const today = new Date().toISOString().split('T')[0];
    document.querySelectorAll('input[type="date"]').forEach(input => {
        if (!input.value) input.value = today;
    });
}

function loadRecentTasks() {
    const tasks = Storage.get('lvyi_tasks', []).slice(-5).reverse();
    const container = document.getElementById('recentTasksList');
    if (tasks.length === 0) {
        container.innerHTML = '<div class="empty-state"><p>暂无任务记录</p></div>';
        return;
    }
    container.innerHTML = tasks.map(t => `
        <div class="task-item ${t.completed ? 'completed' : ''}">
            <div class="task-checkbox ${t.completed ? 'checked' : ''}" onclick="toggleTask(${t.id})">
                ${t.completed ? '<i class="fas fa-check"></i>' : ''}
            </div>
            <div class="task-content">
                <div class="task-title">${escapeHtml(t.name)}</div>
                <div class="task-meta">
                    <span class="priority priority-${t.priority}">${priorityLabel(t.priority)}</span>
                    <span><i class="fas fa-calendar"></i> ${formatDate(t.deadline)}</span>
                </div>
            </div>
            <div class="task-actions">
                <button onclick="deleteTask(${t.id}, event)"><i class="fas fa-trash"></i></button>
            </div>
        </div>
    `).join('');
}

// ==================== 每日工作清单 ====================
function loadDailyTasks() {
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('currentDate').textContent = formatDateLong(today);
    const tasks = Storage.get('lvyi_tasks', []).filter(t => {
        const d = new Date(t.deadline);
        const now = new Date();
        return d.toISOString().split('T')[0] === today || (!t.completed && d >= new Date(now.getTime() - 86400000));
    });
    const container = document.getElementById('dailyTaskList');
    const emptyEl = document.getElementById('dailyEmpty');
    if (tasks.length === 0) {
        container.innerHTML = '';
        emptyEl.style.display = 'block';
        updateDailyProgress(0, 0);
        return;
    }
    emptyEl.style.display = 'none';
    container.innerHTML = tasks.map(t => `
        <div class="checklist-item" onclick="toggleTask(${t.id})">
            <div class="task-checkbox ${t.completed ? 'checked' : ''}">
                ${t.completed ? '<i class="fas fa-check"></i>' : ''}
            </div>
            <div class="task-content">
                <div class="task-title ${t.completed ? 'completed' : ''}">${escapeHtml(t.name)}</div>
                <div class="task-meta">
                    <span class="priority priority-${t.priority}">${priorityLabel(t.priority)}</span>
                    <span>${typeLabel(t.type)}</span>
                </div>
            </div>
        </div>
    `).join('');
    const completed = tasks.filter(t => t.completed).length;
    updateDailyProgress(completed, tasks.length);
}

function updateDailyProgress(completed, total) {
    const pct = total === 0 ? 0 : Math.round((completed / total) * 100);
    document.getElementById('dailyProgress').style.width = pct + '%';
    document.getElementById('dailyProgressText').textContent = pct + '%';
}

function toggleTask(id) {
    const tasks = Storage.get('lvyi_tasks', []);
    const task = tasks.find(t => t.id === id);
    if (task) {
        task.completed = !task.completed;
        Storage.set('lvyi_tasks', tasks);
        loadPageData(currentPage);
    }
}

function deleteTask(id, event) {
    event?.stopPropagation();
    if (!confirm('确定要删除这个任务吗？')) return;
    let tasks = Storage.get('lvyi_tasks', []);
    tasks = tasks.filter(t => t.id !== id);
    Storage.set('lvyi_tasks', tasks);
    loadPageData(currentPage);
    showToast('任务已删除', 'success');
}

// ==================== 客户回访 ====================
function loadCustomers() {
    const search = document.getElementById('customerSearch').value.toLowerCase();
    const status = document.getElementById('followStatus').value;
    let customers = Storage.get('lvyi_customers', []);
    if (search) {
        customers = customers.filter(c => c.name.toLowerCase().includes(search) || c.company.toLowerCase().includes(search));
    }
    if (status !== 'all') {
        customers = customers.filter(c => getCustomerStatus(c) === status);
    }
    const container = document.getElementById('customerList');
    if (customers.length === 0) {
        container.innerHTML = '<div class="empty-state"><p>暂无客户记录</p></div>';
        return;
    }
    container.innerHTML = customers.map(c => {
        const st = getCustomerStatus(c);
        return `
        <div class="customer-item">
            <div class="customer-avatar"><i class="fas fa-user"></i></div>
            <div class="customer-info">
                <div class="customer-name">${escapeHtml(c.name)}</div>
                <div class="customer-company">${escapeHtml(c.company || '无公司信息')} · ${escapeHtml(c.phone || '无电话')}</div>
            </div>
            <div class="customer-meta">
                <div class="customer-date"><i class="fas fa-calendar"></i> ${formatDate(c.date)}</div>
                <span class="status-badge status-${st}">${statusLabel(st)}</span>
            </div>
            <div class="task-actions customer-actions">
                <button onclick="toggleCustomerStatus(${c.id})"><i class="fas ${st === 'done' ? 'fa-undo' : 'fa-check'}"></i></button>
                <button onclick="deleteCustomer(${c.id})"><i class="fas fa-trash"></i></button>
            </div>
        </div>
        `;
    }).join('');
}

function getCustomerStatus(c) {
    if (c.status === 'done') return 'done';
    if (new Date(c.date) < new Date(new Date().setHours(0,0,0,0))) return 'overdue';
    return 'pending';
}

function toggleCustomerStatus(id) {
    const customers = Storage.get('lvyi_customers', []);
    const c = customers.find(x => x.id === id);
    if (c) {
        c.status = c.status === 'done' ? 'pending' : 'done';
        Storage.set('lvyi_customers', customers);
        loadCustomers();
    }
}

function deleteCustomer(id) {
    if (!confirm('确定要删除这个客户吗？')) return;
    let customers = Storage.get('lvyi_customers', []);
    customers = customers.filter(c => c.id !== id);
    Storage.set('lvyi_customers', customers);
    loadCustomers();
    showToast('客户已删除', 'success');
}

function initFilters() {
    document.getElementById('customerSearch')?.addEventListener('input', loadCustomers);
    document.getElementById('followStatus')?.addEventListener('change', loadCustomers);
}

function openCustomerModal() {
    document.getElementById('customerModal').classList.add('active');
    document.getElementById('custDate').value = new Date().toISOString().split('T')[0];
}

function closeCustomerModal() {
    document.getElementById('customerModal').classList.remove('active');
    document.getElementById('customerForm').reset();
}

// ==================== 每周工作任务 ====================
function changeWeek(delta) {
    currentWeekOffset += delta;
    loadWeeklyTasks();
}

function loadWeeklyTasks() {
    const now = new Date();
    const startOfWeek = new Date(now);
    const day = startOfWeek.getDay();
    const diff = startOfWeek.getDate() - day + (day === 0 ? -6 : 1) + currentWeekOffset * 7;
    startOfWeek.setDate(diff);
    startOfWeek.setHours(0, 0, 0, 0);
    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 6);
    endOfWeek.setHours(23, 59, 59, 999);

    document.getElementById('weekRange').textContent = `${formatDateShort(startOfWeek)} - ${formatDateShort(endOfWeek)}`;

    const tasks = Storage.get('lvyi_tasks', []);
    for (let i = 0; i < 7; i++) {
        const d = new Date(startOfWeek);
        d.setDate(startOfWeek.getDate() + i);
        const dayTasks = tasks.filter(t => {
            const td = new Date(t.deadline);
            return td.toISOString().split('T')[0] === d.toISOString().split('T')[0];
        });
        const el = document.getElementById('weekDay' + (d.getDay() === 0 ? 0 : d.getDay()));
        if (el) {
            if (dayTasks.length === 0) {
                el.innerHTML = '<div style="padding:8px;color:var(--text-muted);font-size:12px;text-align:center;">无任务</div>';
            } else {
                el.innerHTML = dayTasks.map(t => `
                    <div class="day-task-item ${t.completed ? 'completed' : ''}" onclick="toggleTask(${t.id})">
                        ${escapeHtml(t.name)}
                    </div>
                `).join('');
            }
        }
    }
}

// ==================== 每月工作任务 ====================
function changeMonth(delta) {
    currentMonthOffset += delta;
    loadMonthlyTasks();
}

function loadMonthlyTasks() {
    const now = new Date();
    now.setMonth(now.getMonth() + currentMonthOffset);
    const year = now.getFullYear();
    const month = now.getMonth();
    document.getElementById('monthDisplay').textContent = `${year}年${month + 1}月`;

    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startPad = firstDay.getDay() === 0 ? 6 : firstDay.getDay() - 1;
    const daysInMonth = lastDay.getDate();

    const tasks = Storage.get('lvyi_tasks', []);
    const taskMap = {};
    tasks.forEach(t => {
        const d = t.deadline;
        if (!taskMap[d]) taskMap[d] = [];
        taskMap[d].push(t);
    });

    let html = '';
    const weekDays = ['一', '二', '三', '四', '五', '六', '日'];
    weekDays.forEach(wd => {
        html += `<div class="calendar-header">${wd}</div>`;
    });

    const today = new Date().toISOString().split('T')[0];

    for (let i = 0; i < startPad; i++) {
        html += '<div class="calendar-day other-month"></div>';
    }
    for (let d = 1; d <= daysInMonth; d++) {
        const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        const dayTasks = taskMap[dateStr] || [];
        const isToday = dateStr === today;
        html += `<div class="calendar-day ${isToday ? 'today' : ''}">
            <div class="day-number">${d}</div>
            <div>${dayTasks.map(t => `<span class="day-task-dot ${t.completed ? 'completed' : ''}"></span>`).join('')}</div>
        </div>`;
    }

    const totalCells = startPad + daysInMonth;
    const remainder = (7 - (totalCells % 7)) % 7;
    for (let i = 0; i < remainder; i++) {
        html += '<div class="calendar-day other-month"></div>';
    }

    document.getElementById('monthlyCalendar').innerHTML = html;

    // 本月概览
    const monthTasks = tasks.filter(t => {
        const td = new Date(t.deadline);
        return td.getFullYear() === year && td.getMonth() === month;
    });
    const completed = monthTasks.filter(t => t.completed).length;
    document.getElementById('monthlyOverview').innerHTML = `
        <div class="stats-row" style="margin-bottom:0;">
            <div class="stat-card">
                <div class="stat-value">${monthTasks.length}</div>
                <div class="stat-label">本月任务</div>
            </div>
            <div class="stat-card">
                <div class="stat-value">${completed}</div>
                <div class="stat-label">已完成</div>
            </div>
            <div class="stat-card">
                <div class="stat-value">${monthTasks.length - completed}</div>
                <div class="stat-label">待完成</div>
            </div>
        </div>
    `;
}

// ==================== 健身计划 ====================
function loadFitnessPlan() {
    const plans = Storage.get('lvyi_fitness', []);
    const total = plans.length;
    const completed = plans.filter(p => p.completed).length;
    const totalMinutes = plans.reduce((sum, p) => sum + (p.duration || 0), 0);

    document.getElementById('totalWorkouts').textContent = total;
    document.getElementById('totalMinutes').textContent = totalMinutes;
    document.getElementById('completedWorkouts').textContent = completed;

    const container = document.getElementById('fitnessList');
    if (plans.length === 0) {
        container.innerHTML = '<div class="empty-state"><p>暂无健身计划</p></div>';
        return;
    }
    container.innerHTML = plans.map(p => `
        <div class="fitness-item">
            <div class="fitness-icon"><i class="fas ${fitnessIcon(p.type)}"></i></div>
            <div class="fitness-details">
                <div class="fitness-name">${escapeHtml(p.name)}</div>
                <div class="fitness-meta">${fitnessTypeLabel(p.type)} · ${p.duration}分钟 · ${formatDate(p.date)}</div>
            </div>
            <div class="task-actions">
                <button onclick="toggleFitness(${p.id})"><i class="fas ${p.completed ? 'fa-undo' : 'fa-check'}"></i></button>
                <button onclick="deleteFitness(${p.id})"><i class="fas fa-trash"></i></button>
            </div>
        </div>
    `).join('');
}

function toggleFitness(id) {
    const plans = Storage.get('lvyi_fitness', []);
    const p = plans.find(x => x.id === id);
    if (p) {
        p.completed = !p.completed;
        Storage.set('lvyi_fitness', plans);
        loadFitnessPlan();
    }
}

function deleteFitness(id) {
    if (!confirm('确定要删除吗？')) return;
    let plans = Storage.get('lvyi_fitness', []);
    plans = plans.filter(p => p.id !== id);
    Storage.set('lvyi_fitness', plans);
    loadFitnessPlan();
    showToast('已删除', 'success');
}

function openFitnessModal() {
    document.getElementById('fitnessModal').classList.add('active');
    document.getElementById('fitnessDate').value = new Date().toISOString().split('T')[0];
}

function closeFitnessModal() {
    document.getElementById('fitnessModal').classList.remove('active');
    document.getElementById('fitnessForm').reset();
}

// ==================== 学习计划 ====================
function loadStudyPlan() {
    const plans = Storage.get('lvyi_study', []);
    const total = plans.length;
    const completed = plans.filter(p => p.completed).length;
    const totalHours = plans.reduce((sum, p) => sum + (p.hours || 0), 0);

    document.getElementById('totalStudy').textContent = total;
    document.getElementById('totalStudyHours').textContent = totalHours;
    document.getElementById('completedStudy').textContent = completed;

    const container = document.getElementById('studyList');
    if (plans.length === 0) {
        container.innerHTML = '<div class="empty-state"><p>暂无学习计划</p></div>';
        return;
    }
    container.innerHTML = plans.map((p, idx) => {
        const progress = p.completed ? 100 : Math.floor(Math.random() * 60);
        return `
        <div class="study-item">
            <div class="study-icon"><i class="fas ${studyIcon(p.category)}"></i></div>
            <div class="study-details">
                <div class="study-name">${escapeHtml(p.name)}</div>
                <div class="study-meta">${studyCategoryLabel(p.category)} · ${p.hours}小时 · 目标${formatDate(p.date)}</div>
                <div class="study-progress">
                    <div class="study-progress-bar" style="width:${progress}%"></div>
                </div>
            </div>
            <div class="task-actions">
                <button onclick="toggleStudy(${p.id})"><i class="fas ${p.completed ? 'fa-undo' : 'fa-check'}"></i></button>
                <button onclick="deleteStudy(${p.id})"><i class="fas fa-trash"></i></button>
            </div>
        </div>
        `;
    }).join('');
}

function toggleStudy(id) {
    const plans = Storage.get('lvyi_study', []);
    const p = plans.find(x => x.id === id);
    if (p) {
        p.completed = !p.completed;
        Storage.set('lvyi_study', plans);
        loadStudyPlan();
    }
}

function deleteStudy(id) {
    if (!confirm('确定要删除吗？')) return;
    let plans = Storage.get('lvyi_study', []);
    plans = plans.filter(p => p.id !== id);
    Storage.set('lvyi_study', plans);
    loadStudyPlan();
    showToast('已删除', 'success');
}

function openStudyModal() {
    document.getElementById('studyModal').classList.add('active');
    document.getElementById('studyDate').value = new Date().toISOString().split('T')[0];
}

function closeStudyModal() {
    document.getElementById('studyModal').classList.remove('active');
    document.getElementById('studyForm').reset();
}

// ==================== 付费功能 ====================
function openPaymentModal() {
    document.getElementById('paymentModal').classList.add('active');
}

function closePaymentModal() {
    document.getElementById('paymentModal').classList.remove('active');
}

function subscribe(plan) {
    if (!currentUser) return;
    const users = Storage.get('lvyi_users', []);
    const user = users.find(u => u.id === currentUser.id);
    if (user) {
        user.isVip = true;
        const now = new Date();
        if (plan === 'monthly') {
            now.setMonth(now.getMonth() + 1);
        } else {
            now.setFullYear(now.getFullYear() + 1);
        }
        user.vipExpire = now.toISOString();
        Storage.set('lvyi_users', users);
        currentUser = user;
        Storage.set('lvyi_user', user);
        updateVipUI();
        closePaymentModal();
        showToast(`订阅成功！有效期至 ${formatDate(user.vipExpire)}`, 'success');
    }
}

// ==================== 工具函数 ====================
function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast ${type} show`;
    setTimeout(() => toast.classList.remove('show'), 3000);
}

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function formatDate(dateStr) {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}

function formatDateLong(dateStr) {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    const weekDays = ['周日','周一','周二','周三','周四','周五','周六'];
    return `${d.getFullYear()}年${d.getMonth()+1}月${d.getDate()}日 ${weekDays[d.getDay()]}`;
}

function formatDateShort(date) {
    const d = new Date(date);
    return `${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}

function priorityLabel(p) {
    const map = { high: '高', medium: '中', low: '低' };
    return map[p] || p;
}

function typeLabel(t) {
    const map = { daily: '每日工作', weekly: '每周工作', monthly: '每月工作', fitness: '健身', study: '学习', customer: '客户回访' };
    return map[t] || t;
}

function statusLabel(s) {
    const map = { pending: '待回访', done: '已回访', overdue: '已逾期' };
    return map[s] || s;
}

function fitnessIcon(type) {
    const map = { cardio: 'fa-running', strength: 'fa-dumbbell', flexibility: 'fa-spa', other: 'fa-bolt' };
    return map[type] || 'fa-bolt';
}

function fitnessTypeLabel(type) {
    const map = { cardio: '有氧运动', strength: '力量训练', flexibility: '柔韧性', other: '其他' };
    return map[type] || type;
}

function studyIcon(cat) {
    const map = { tech: 'fa-laptop-code', language: 'fa-language', business: 'fa-briefcase', other: 'fa-book' };
    return map[cat] || 'fa-book';
}

function studyCategoryLabel(cat) {
    const map = { tech: '技术', language: '语言', business: '商业', other: '其他' };
    return map[cat] || cat;
}

// 点击模态框外部关闭
document.querySelectorAll('.modal').forEach(modal => {
    modal.addEventListener('click', (e) => {
        if (e.target === modal && modal.id !== 'authModal') {
            modal.classList.remove('active');
        }
    });
});
