// 数据互评转换平台 - 主应用脚本
console.log('app.js 已加载');

// 全局变量
let currentSection = 'provinces';

// 页面加载完成后执行
document.addEventListener('DOMContentLoaded', function() {
    console.log('页面加载完成');
    
    // 显示初始数据
    displayGradingPoints();
    displaySubjects();
    displayRules();
    
    // 绑定导航事件
    bindNavigationEvents();
    
    // 自动加载数据库中的报名数据
    loadExistingRegistrationData();
    
    // 测试导航功能
    console.log('测试导航功能...');
    const navLinks = document.querySelectorAll('.nav-link');
    console.log('找到导航链接数量:', navLinks.length);
    navLinks.forEach(link => {
        console.log('导航链接:', link.getAttribute('data-section'));
    });
    
    const sections = document.querySelectorAll('.section-content');
    console.log('找到内容区域数量:', sections.length);
    sections.forEach(section => {
        console.log('内容区域:', section.id);
    });
});

// 自动加载数据库中的报名数据
async function loadExistingRegistrationData() {
    try {
        console.log('自动加载数据库中的报名数据...');
        const response = await fetch('/api/registration-data');
        if (response.ok) {
            const result = await response.json();
            const data = result.data || [];
            
            if (data.length > 0) {
                console.log('数据库中有报名数据，自动显示:', data.length, '条');
                // 转换数据格式并显示
                const processedData = convertDbDataToProcessedFormat(data);
                displayRegistrationData(processedData);
                // 移除弹窗，静默加载
            } else {
                console.log('数据库中没有报名数据');
            }
        }
    } catch (error) {
        console.error('自动加载报名数据失败:', error);
    }
}

// 绑定导航事件
function bindNavigationEvents() {
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const section = this.getAttribute('data-section');
            if (section) {
                switchSection(section);
            }
        });
    });
}

// 导航功能
function switchSection(sectionName) {
    console.log('切换到:', sectionName);
    currentSection = sectionName;
    
    // 隐藏所有部分
    document.querySelectorAll('.section-content').forEach(section => {
        section.style.display = 'none';
    });
    
    // 显示选中的部分
    const targetSection = document.getElementById(sectionName + '-section');
    if (targetSection) {
        targetSection.style.display = 'block';
        console.log('显示模块:', sectionName);
    } else {
        console.error('找不到模块:', sectionName + '-section');
    }
    
    // 更新导航状态
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
    });
    
    const activeLink = document.querySelector(`[data-section="${sectionName}"]`);
    if (activeLink) {
        activeLink.classList.add('active');
        console.log('激活导航:', sectionName);
    } else {
        console.error('找不到导航链接:', sectionName);
    }
}

// ==================== 省份管理功能 ====================

// 显示评卷点数据 - 从数据库动态加载
async function displayGradingPoints() {
    const tbody = document.getElementById('provinces-table-body');
    if (tbody) {
        tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted">加载中...</td></tr>';
        
        try {
            const response = await fetch('/api/grading-points');
            if (!response.ok) {
                throw new Error('获取评卷点数据失败');
            }
            
            const result = await response.json();
            
            // 处理API返回的数据格式
            const data = result.data || result;
            
            if (data.length === 0) {
                tbody.innerHTML = `
                    <tr>
                        <td colspan="5" class="text-center text-muted py-4">
                            <i class="bi bi-inbox" style="font-size: 2rem;"></i>
                            <p class="mt-2 mb-0">暂无评卷点数据</p>
                        </td>
                    </tr>
                `;
                return;
            }
            
            let html = '';
            data.forEach((item, index) => {
                // 处理优势科目显示
                let advantageousSubjects = '-';
                if (item.advantageousSubjects) {
                    if (Array.isArray(item.advantageousSubjects)) {
                        advantageousSubjects = item.advantageousSubjects.join(', ');
                    } else if (typeof item.advantageousSubjects === 'object') {
                        advantageousSubjects = Object.keys(item.advantageousSubjects).join(', ');
                    } else if (typeof item.advantageousSubjects === 'string') {
                        advantageousSubjects = item.advantageousSubjects;
                    }
                }
                
                // 处理禁评科目显示
                let forbiddenSubjects = '-';
                if (item.forbiddenSubjects) {
                    if (Array.isArray(item.forbiddenSubjects)) {
                        forbiddenSubjects = item.forbiddenSubjects.join(', ');
                    } else if (typeof item.forbiddenSubjects === 'string') {
                        forbiddenSubjects = item.forbiddenSubjects;
                    }
                }
                
                html += `
                    <tr>
                        <td>${item.provinceName || '-'}</td>
                        <td>${advantageousSubjects}</td>
                        <td>${forbiddenSubjects}</td>
                        <td><span class="badge ${item.isGradingPoint ? 'bg-success' : 'bg-secondary'}">${item.isGradingPoint ? '是' : '否'}</span></td>
                        <td>
                            <button class="btn btn-outline-primary btn-sm" onclick="editGradingPoint(${item.id})">编辑</button>
                            <button class="btn btn-outline-danger btn-sm" onclick="deleteGradingPoint(${item.id})">删除</button>
                        </td>
                    </tr>
                `;
            });
            
            tbody.innerHTML = html;
        } catch (error) {
            console.error('加载评卷点数据失败:', error);
            tbody.innerHTML = `
                <tr>
                    <td colspan="5" class="text-center text-danger py-4">
                        <i class="bi bi-exclamation-triangle" style="font-size: 2rem;"></i>
                        <p class="mt-2 mb-0">加载失败: ${error.message}</p>
                    </td>
                </tr>
            `;
        }
    }
}

// 添加评卷点
function addGradingPoint() {
    showGradingPointModal();
}

// 显示评卷点模态框
async function showGradingPointModal(data = null) {
    try {
        // 获取所有省份数据
        const response = await fetch('/api/grading-points');
        if (!response.ok) {
            throw new Error('获取省份数据失败');
        }
        
        const result = await response.json();
        
        // 处理API返回的数据格式
        const provinces = result.data || result;
        
        // 确保provinces是数组
        if (!Array.isArray(provinces)) {
            console.error('省份数据不是数组格式:', provinces);
            throw new Error('省份数据格式错误');
        }
        
        // 生成省份选项
        let provinceOptions = '<option value="">请选择省份</option>';
        provinces.forEach(province => {
            const selected = data && data.provinceCode === province.provinceCode ? 'selected' : '';
            provinceOptions += `<option value="${province.provinceCode}" data-name="${province.provinceName}" ${selected}>${province.provinceName}</option>`;
        });
        
        const modalHtml = `
            <div class="modal fade" id="gradingPointModal" tabindex="-1">
                <div class="modal-dialog">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title">${data ? '编辑评卷点' : '新增评卷点'}</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <form id="gradingPointForm">
                                <div class="mb-3">
                                    <label class="form-label">选择省份</label>
                                    <select class="form-select" id="provinceSelect" required>
                                        ${provinceOptions}
                                    </select>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">省份代码</label>
                                    <input type="text" class="form-control" id="provinceCode" value="${data ? data.provinceCode : ''}" readonly>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">省份名称</label>
                                    <input type="text" class="form-control" id="provinceName" value="${data ? data.provinceName : ''}" readonly>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">是否为评卷点</label>
                                    <select class="form-select" id="isGradingPoint">
                                        <option value="true" ${data && data.isGradingPoint ? 'selected' : ''}>是</option>
                                        <option value="false" ${data && !data.isGradingPoint ? 'selected' : ''}>否</option>
                                    </select>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">优势科目</label>
                                    <select class="form-select" id="advantageousSubjects" multiple>
                                        <option value="经济法">经济法</option>
                                        <option value="中级会计实务">中级会计实务</option>
                                        <option value="财务管理">财务管理</option>
                                    </select>
                                    <small class="form-text text-muted">按住Ctrl键可多选</small>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">禁评科目</label>
                                    <select class="form-select" id="forbiddenSubjects" multiple>
                                        <option value="经济法">经济法</option>
                                        <option value="中级会计实务">中级会计实务</option>
                                        <option value="财务管理">财务管理</option>
                                    </select>
                                    <small class="form-text text-muted">按住Ctrl键可多选</small>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">评卷院校</label>
                                    <input type="text" class="form-control" id="gradingInstitution" value="${data ? data.institution : ''}" placeholder="请输入评卷院校名称">
                                </div>
                            </form>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">取消</button>
                            <button type="button" class="btn btn-primary" onclick="${data ? 'updateGradingPoint()' : 'saveGradingPoint()'}">保存</button>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        // 移除已存在的模态框
        const existingModal = document.getElementById('gradingPointModal');
        if (existingModal) {
            existingModal.remove();
        }
        
        // 添加新模态框
        document.body.insertAdjacentHTML('beforeend', modalHtml);
        
        // 如果是编辑模式，设置编辑ID
        if (data && data.id) {
            const modal = document.getElementById('gradingPointModal');
            modal.setAttribute('data-edit-id', data.id);
        }
        
        // 绑定省份选择事件
        setTimeout(() => {
            const provinceSelect = document.getElementById('provinceSelect');
            if (provinceSelect) {
                provinceSelect.addEventListener('change', function() {
                    const selectedOption = this.options[this.selectedIndex];
                    if (selectedOption.value) {
                        document.getElementById('provinceCode').value = selectedOption.value;
                        document.getElementById('provinceName').value = selectedOption.getAttribute('data-name');
                    } else {
                        document.getElementById('provinceCode').value = '';
                        document.getElementById('provinceName').value = '';
                    }
                });
            }
            
            // 如果是编辑模式，设置已选择的科目
            if (data) {
                if (data.advantageousSubjects) {
                    const subjects = Array.isArray(data.advantageousSubjects) 
                        ? data.advantageousSubjects 
                        : data.advantageousSubjects.split(',').map(s => s.trim());
                    
                    const advantageousSelect = document.getElementById('advantageousSubjects');
                    Array.from(advantageousSelect.options).forEach(option => {
                        if (subjects.includes(option.value)) {
                            option.selected = true;
                        }
                    });
                }
                
                if (data.forbiddenSubjects) {
                    const subjects = Array.isArray(data.forbiddenSubjects) 
                        ? data.forbiddenSubjects 
                        : data.forbiddenSubjects.split(',').map(s => s.trim());
                    
                    const forbiddenSelect = document.getElementById('forbiddenSubjects');
                    Array.from(forbiddenSelect.options).forEach(option => {
                        if (subjects.includes(option.value)) {
                            option.selected = true;
                        }
                    });
                }
            }
        }, 100);
        
        // 显示模态框
        const modal = new bootstrap.Modal(document.getElementById('gradingPointModal'));
        modal.show();
        
    } catch (error) {
        console.error('获取省份数据失败:', error);
        alert('获取省份数据失败: ' + error.message);
    }
}

// 保存评卷点
async function saveGradingPoint() {
    const formData = {
        provinceCode: document.getElementById('provinceCode').value,
        provinceName: document.getElementById('provinceName').value,
        isGradingPoint: document.getElementById('isGradingPoint').value === 'true',
        advantageousSubjects: Array.from(document.getElementById('advantageousSubjects').selectedOptions).map(option => option.value),
        forbiddenSubjects: Array.from(document.getElementById('forbiddenSubjects').selectedOptions).map(option => option.value),
        institution: document.getElementById('gradingInstitution').value
    };
    
    try {
        const response = await fetch('/api/grading-points', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(formData)
        });
        
        if (!response.ok) {
            throw new Error('保存失败');
        }
        
        alert('评卷点保存成功！');
        
        // 关闭模态框
        const modal = bootstrap.Modal.getInstance(document.getElementById('gradingPointModal'));
        modal.hide();
        
        // 刷新数据
        displayGradingPoints();
    } catch (error) {
        console.error('保存评卷点失败:', error);
        alert('保存失败: ' + error.message);
    }
}

// 编辑评卷点
async function editGradingPoint(id) {
    try {
        const response = await fetch(`/api/grading-points/${id}`);
        if (!response.ok) {
            throw new Error('获取评卷点数据失败');
        }
        
        const result = await response.json();
        const data = result.data || result;
        showGradingPointModal(data);
    } catch (error) {
        console.error('获取评卷点数据失败:', error);
        alert('获取数据失败: ' + error.message);
    }
}

// 更新评卷点
async function updateGradingPoint() {
    // 从模态框中获取当前编辑的ID
    const modal = document.getElementById('gradingPointModal');
    const editId = modal.getAttribute('data-edit-id');
    
    const formData = {
        provinceCode: document.getElementById('provinceCode').value,
        provinceName: document.getElementById('provinceName').value,
        isGradingPoint: document.getElementById('isGradingPoint').value === 'true',
        advantageousSubjects: Array.from(document.getElementById('advantageousSubjects').selectedOptions).map(option => option.value),
        forbiddenSubjects: Array.from(document.getElementById('forbiddenSubjects').selectedOptions).map(option => option.value),
        institution: document.getElementById('gradingInstitution').value
    };
    
    try {
        const response = await fetch(`/api/grading-points/${editId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(formData)
        });
        
        if (!response.ok) {
            throw new Error('更新失败');
        }
        
        alert('评卷点更新成功！');
        
        // 关闭模态框
        const modal = bootstrap.Modal.getInstance(document.getElementById('gradingPointModal'));
        modal.hide();
        
        // 刷新数据
        displayGradingPoints();
    } catch (error) {
        console.error('更新评卷点失败:', error);
        alert('更新失败: ' + error.message);
    }
}

// 删除评卷点
async function deleteGradingPoint(id) {
    if (confirm('确定要删除这个评卷点吗？')) {
        try {
            const response = await fetch(`/api/grading-points/${id}`, {
                method: 'DELETE'
            });
            
            if (!response.ok) {
                throw new Error('删除失败');
            }
            
            alert('评卷点删除成功！');
            displayGradingPoints();
        } catch (error) {
            console.error('删除评卷点失败:', error);
            alert('删除失败: ' + error.message);
        }
    }
}

// 填充调研数据
async function populateGradingPoints() {
    if (confirm('确定要填充调研汇总表数据吗？这将更新所有省份的优势科目和禁评科目信息。')) {
        try {
            const response = await fetch('/api/data-population/populate-grading-points', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                }
            });
            
            if (!response.ok) {
                throw new Error('填充数据失败');
            }
            
            const result = await response.json();
            
            if (result.success) {
                alert(result.message);
                // 刷新数据
                displayGradingPoints();
            } else {
                throw new Error(result.error || '填充数据失败');
            }
        } catch (error) {
            console.error('填充调研数据失败:', error);
            alert('填充数据失败: ' + error.message);
        }
    }
}

// ==================== 科目管理功能 ====================

// 显示科目数据 - 从数据库动态加载
async function displaySubjects() {
    const tbody = document.getElementById('subjects-table-body');
    if (tbody) {
        tbody.innerHTML = '<tr><td colspan="3" class="text-center text-muted">加载中...</td></tr>';
        
        try {
            const response = await fetch('/api/subjects');
            if (!response.ok) {
                throw new Error('获取科目数据失败');
            }
            
            const result = await response.json();
            
            // 处理API返回的数据格式
            const data = result.data || result;
            
            if (data.length === 0) {
                tbody.innerHTML = `
                    <tr>
                        <td colspan="3" class="text-center text-muted py-4">
                            <i class="bi bi-inbox" style="font-size: 2rem;"></i>
                            <p class="mt-2 mb-0">暂无科目数据</p>
                        </td>
                    </tr>
                `;
                return;
            }
            
            let html = '';
            data.forEach((item, index) => {
                html += `
                    <tr>
                        <td>${item.subjectName}</td>
                        <td>${item.workloadCoefficient}</td>
                        <td>
                            <button class="btn btn-outline-primary btn-sm" onclick="editSubject(${item.id})">编辑</button>
                            <button class="btn btn-outline-danger btn-sm" onclick="deleteSubject(${item.id})">删除</button>
                        </td>
                    </tr>
                `;
            });
            
            tbody.innerHTML = html;
        } catch (error) {
            console.error('加载科目数据失败:', error);
            tbody.innerHTML = `
                <tr>
                    <td colspan="3" class="text-center text-danger py-4">
                        <i class="bi bi-exclamation-triangle" style="font-size: 2rem;"></i>
                        <p class="mt-2 mb-0">加载失败: ${error.message}</p>
                    </td>
                </tr>
            `;
        }
    }
}

// 添加科目
function addSubject() {
    showSubjectModal();
}

// 显示科目模态框
function showSubjectModal(data = null) {
    const modalHtml = `
        <div class="modal fade" id="subjectModal" tabindex="-1">
            <div class="modal-dialog">
                <div class="modal-content">
                    <div class="modal-header">
                        <h5 class="modal-title">${data ? '编辑科目' : '新增科目'}</h5>
                        <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body">
                        <form id="subjectForm">
                            <div class="mb-3">
                                <label class="form-label">科目代码</label>
                                <input type="text" class="form-control" id="subjectCode" value="${data ? data.subjectCode : ''}" required>
                            </div>
                            <div class="mb-3">
                                <label class="form-label">科目名称</label>
                                <input type="text" class="form-control" id="subjectName" value="${data ? data.subjectName : ''}" required>
                            </div>
                            <div class="mb-3">
                                <label class="form-label">工作量系数</label>
                                <input type="number" class="form-control" id="workloadCoefficient" value="${data ? data.workloadCoefficient : ''}" step="0.1" required>
                            </div>
                            <div class="mb-3">
                                <label class="form-label">科目描述</label>
                                <textarea class="form-control" id="description" rows="3">${data ? data.description : ''}</textarea>
                            </div>
                        </form>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">取消</button>
                        <button type="button" class="btn btn-primary" onclick="${data ? 'updateSubject()' : 'saveSubject()'}">保存</button>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    // 移除已存在的模态框
    const existingModal = document.getElementById('subjectModal');
    if (existingModal) {
        existingModal.remove();
    }
    
    // 添加新模态框
    document.body.insertAdjacentHTML('beforeend', modalHtml);
    
    // 如果是编辑模式，设置编辑ID
    if (data && data.id) {
        const modal = document.getElementById('subjectModal');
        modal.setAttribute('data-edit-id', data.id);
    }
    
    // 显示模态框
    const modal = new bootstrap.Modal(document.getElementById('subjectModal'));
    modal.show();
}

// 保存科目
async function saveSubject() {
    const formData = {
        subjectCode: document.getElementById('subjectCode').value,
        subjectName: document.getElementById('subjectName').value,
        workloadCoefficient: document.getElementById('workloadCoefficient').value,
        description: document.getElementById('description').value
    };
    
    try {
        const response = await fetch('/api/subjects', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(formData)
        });
        
        if (!response.ok) {
            throw new Error('保存失败');
        }
        
        alert('科目保存成功！');
        
        // 关闭模态框
        const modal = bootstrap.Modal.getInstance(document.getElementById('subjectModal'));
        modal.hide();
        
        // 刷新数据
        displaySubjects();
    } catch (error) {
        console.error('保存科目失败:', error);
        alert('保存失败: ' + error.message);
    }
}

// 编辑科目
async function editSubject(id) {
    try {
        const response = await fetch(`/api/subjects/${id}`);
        if (!response.ok) {
            throw new Error('获取科目数据失败');
        }
        
        const result = await response.json();
        const data = result.data || result;
        showSubjectModal(data);
    } catch (error) {
        console.error('获取科目数据失败:', error);
        alert('获取数据失败: ' + error.message);
    }
}

// 更新科目
async function updateSubject() {
    // 从模态框中获取当前编辑的ID
    const modal = document.getElementById('subjectModal');
    const editId = modal.getAttribute('data-edit-id');
    
    const formData = {
        subjectCode: document.getElementById('subjectCode').value,
        subjectName: document.getElementById('subjectName').value,
        workloadCoefficient: document.getElementById('workloadCoefficient').value,
        description: document.getElementById('description').value
    };
    
    try {
        const response = await fetch(`/api/subjects/${editId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(formData)
        });
        
        if (!response.ok) {
            throw new Error('更新失败');
        }
        
        alert('科目更新成功！');
        
        // 关闭模态框
        const modal = bootstrap.Modal.getInstance(document.getElementById('subjectModal'));
        modal.hide();
        
        // 刷新数据
        displaySubjects();
    } catch (error) {
        console.error('更新科目失败:', error);
        alert('更新失败: ' + error.message);
    }
}

// 删除科目
async function deleteSubject(id) {
    if (confirm('确定要删除这个科目吗？')) {
        try {
            const response = await fetch(`/api/subjects/${id}`, {
                method: 'DELETE'
            });
            
            if (!response.ok) {
                throw new Error('删除失败');
            }
            
            alert('科目删除成功！');
            displaySubjects();
        } catch (error) {
            console.error('删除科目失败:', error);
            alert('删除失败: ' + error.message);
        }
    }
}

// ==================== 互评方案功能 ====================

// 显示规则设置
function displayRules() {
    console.log('显示规则设置');
    
    // 显示评卷点信息
    displayGradingPointInfo();
    
    // 显示互评规则
    displayMutualEvaluationRules();
}

// 显示评卷点信息
async function displayGradingPointInfo() {
    try {
        const response = await fetch('/api/grading-points');
        if (!response.ok) {
            throw new Error('获取评卷点数据失败');
        }
        
        const result = await response.json();
        const data = result.data || result;
        
        // 统计评卷点数量
        const gradingPointCount = data.filter(item => item.isGradingPoint).length;
        document.getElementById('gradingPointCount').textContent = gradingPointCount;
        
        // 显示评卷点名称列表
        displayGradingPointNames(data.filter(item => item.isGradingPoint));
        
    } catch (error) {
        console.error('获取评卷点信息失败:', error);
    }
}

// 显示评卷点名称列表
function displayGradingPointNames(gradingPoints) {
    const namesContainer = document.getElementById('gradingPointNames');
    if (!namesContainer) return;
    
    // 提取评卷点名称并用顿号连接
    const names = gradingPoints.map(point => point.provinceName);
    namesContainer.textContent = names.join('、');
}

// 显示互评规则
function displayMutualEvaluationRules() {
    const tbody = document.getElementById('rules-table-body');
    if (!tbody) return;
    
    // 互评规则数据
    const rules = [
        {
            id: 1,
            rule: '科目工作量系数设置：经济法1.1，中级会计实务1.2，财务管理0.6'
        },
        {
            id: 2,
            rule: '评卷点工作量分配范围：95%-105%之间浮动'
        },
        {
            id: 3,
            rule: '评卷点科目偏好设置：优势科目只考虑1、2优先级，优先1'
        },
        {
            id: 4,
            rule: '禁评科目省份不参与分配'
        },
        {
            id: 5,
            rule: '一个省份只能评一个科目，最多可以评一个科目的两个批次'
        },
        {
            id: 6,
            rule: '代评省份处理规则：包含的省份整体放在一起分配，也可以拆分开给别的评卷点'
        },
        {
            id: 7,
            rule: '一个批次科目评卷点不限制'
        },
        {
            id: 8,
            rule: '分配前后工作量变化阀值(分配后/分配前) = 25%'
        }
    ];
    
    let html = '';
    rules.forEach((rule, index) => {
        html += `
            <tr>
                <td>${index + 1}</td>
                <td>${rule.rule}</td>
                <td>
                    <button class="btn btn-outline-primary btn-sm" onclick="editRule(${rule.id})">
                        <i class="bi bi-pencil"></i> 编辑
                    </button>
                </td>
            </tr>
        `;
    });
    
    tbody.innerHTML = html;
}

// 编辑规则
function editRule(ruleId) {
    console.log('编辑规则:', ruleId);
    alert('规则编辑功能开发中...');
}

// 显示数据加载对话框
function showLoadDataDialog() {
    const modalHtml = `
        <div class="modal fade" id="loadDataModal" tabindex="-1">
            <div class="modal-dialog modal-lg">
                <div class="modal-content">
                    <div class="modal-header">
                        <h5 class="modal-title">加载报名数据</h5>
                        <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body">
                        <div class="mb-3">
                            <label class="form-label">选择Excel文件</label>
                            <div class="input-group">
                                <input type="text" class="form-control" id="selectedFileName" placeholder="请选择文件..." readonly>
                                <button class="btn btn-outline-secondary" type="button" onclick="selectDataFile()">选择文件</button>
                            </div>
                            <input type="file" id="dataFileInput" accept=".xlsx,.xls" style="display: none;" onchange="handleFileSelect()">
                        </div>
                        
                        <div id="columnMappingSection" style="display: none;">
                            <h6>列映射设置</h6>
                            <div class="row">
                                <div class="col-md-6">
                                    <div class="mb-2">
                                        <label class="form-label">省份列</label>
                                        <select class="form-select" id="provinceColumn">
                                            <option value="">请选择...</option>
                                        </select>
                                        <small class="form-text text-muted">系统将自动识别科目批次列（中级会计实务1、财务管理1、经济法1等）</small>
                                    </div>
                                </div>
                            </div>
                        </div>
                        
                        <div id="importProgress" style="display: none;">
                            <div class="progress">
                                <div class="progress-bar" role="progressbar" style="width: 0%"></div>
                            </div>
                            <small class="text-muted">正在导入数据...</small>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">取消</button>
                        <button type="button" class="btn btn-primary" id="confirmImportBtn" onclick="confirmImport()" disabled>确认导入</button>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    // 移除已存在的模态框
    const existingModal = document.getElementById('loadDataModal');
    if (existingModal) {
        existingModal.remove();
    }
    
    // 添加新模态框
    document.body.insertAdjacentHTML('beforeend', modalHtml);
    
    // 显示模态框
    const modal = new bootstrap.Modal(document.getElementById('loadDataModal'));
    modal.show();
}

// 选择数据文件
function selectDataFile() {
    document.getElementById('dataFileInput').click();
}

// 处理文件选择
function handleFileSelect() {
    const fileInput = document.getElementById('dataFileInput');
    const fileNameInput = document.getElementById('selectedFileName');
    const confirmBtn = document.getElementById('confirmImportBtn');
    
    if (fileInput.files.length > 0) {
        const file = fileInput.files[0];
        fileNameInput.value = file.name;
        confirmBtn.disabled = false;
        
        // 读取Excel文件
        readExcelFile(file);
    }
}

// 读取Excel文件
function readExcelFile(file) {
    const reader = new FileReader();
    
    reader.onload = function(e) {
        try {
            console.log('开始读取Excel文件:', file.name);
            const data = new Uint8Array(e.target.result);
            const workbook = XLSX.read(data, { type: 'array' });
            
            if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
                throw new Error('Excel文件中没有找到工作表');
            }
            
            const firstSheetName = workbook.SheetNames[0];
            console.log('使用工作表:', firstSheetName);
            const worksheet = workbook.Sheets[firstSheetName];
            
            // 将Excel数据转换为JSON，保留空值
            const jsonData = XLSX.utils.sheet_to_json(worksheet, { 
                header: 1,
                defval: '',
                blankrows: false
            });
            
            console.log('Excel数据行数:', jsonData.length);
            console.log('第一行数据:', jsonData[0]);
            
            if (!jsonData || jsonData.length < 2) {
                throw new Error('Excel文件数据不足，至少需要标题行和一行数据');
            }
            
            // 显示列映射选项
            showColumnMapping(jsonData);
            
        } catch (error) {
            console.error('Excel文件读取错误:', error);
            alert('Excel文件读取失败: ' + error.message);
        }
    };
    
    reader.onerror = function() {
        console.error('文件读取错误');
        alert('文件读取失败，请重试');
    };
    
    reader.readAsArrayBuffer(file);
}

// 显示列映射选项
function showColumnMapping(jsonData) {
    const columnMappingSection = document.getElementById('columnMappingSection');
    const provinceColumn = document.getElementById('provinceColumn');
    
    // 获取第一行作为列标题
    const headers = jsonData[0] || [];
    console.log('Excel列标题:', headers);
    console.log('Excel列标题详情:');
    headers.forEach((header, index) => {
        console.log(`第${index}列: "${header}" (类型: ${typeof header})`);
    });
    
    // 生成省份列选项 - 更智能的识别
    provinceColumn.innerHTML = '<option value="">请选择...</option>';
    headers.forEach((header, index) => {
        if (header && typeof header === 'string') {
            const headerLower = header.toLowerCase();
            // 检查是否包含省份相关关键词
            if (headerLower.includes('省') || headerLower.includes('市') || 
                headerLower.includes('区') || headerLower.includes('地区') ||
                headerLower.includes('省份') || headerLower.includes('城市')) {
                provinceColumn.innerHTML += `<option value="${index}">${String.fromCharCode(65 + index)}列 - ${header}</option>`;
            }
        }
    });
    
    // 如果没有找到合适的列，显示所有列供用户选择
    if (provinceColumn.options.length <= 1) {
        console.log('未找到省份列，显示所有列');
        headers.forEach((header, index) => {
            if (header && typeof header === 'string') {
                provinceColumn.innerHTML += `<option value="${index}">${String.fromCharCode(65 + index)}列 - ${header}</option>`;
            }
        });
    }
    
    // 存储Excel数据供后续使用
    window.excelData = jsonData;
    
    columnMappingSection.style.display = 'block';
    console.log('列映射选项已显示');
}

// 确认导入
function confirmImport() {
    const importProgress = document.getElementById('importProgress');
    const progressBar = importProgress.querySelector('.progress-bar');
    const confirmBtn = document.getElementById('confirmImportBtn');
    
    // 获取列映射设置
    const provinceColumnIndex = document.getElementById('provinceColumn').value;
    
    if (!provinceColumnIndex) {
        alert('请选择省份列');
        return;
    }
    
    // 显示进度条
    importProgress.style.display = 'block';
    confirmBtn.disabled = true;
    
    // 处理Excel数据
    processExcelData(provinceColumnIndex);
    
    // 模拟导入进度
    let progress = 0;
    const interval = setInterval(() => {
        progress += 20;
        progressBar.style.width = progress + '%';
        
        if (progress >= 100) {
            clearInterval(interval);
            
            // 关闭模态框
            const modal = bootstrap.Modal.getInstance(document.getElementById('loadDataModal'));
            modal.hide();
            
            // 切换到加载数据页面
            switchSection('load-data');
        }
    }, 100);
}

// 处理Excel数据 - 重新实现真正的数据读取
function processExcelData(provinceColIndex) {
    if (!window.excelData || !window.excelData.length) {
        alert('没有可用的Excel数据');
        return;
    }
    
    const data = window.excelData;
    const headers = data[0] || [];
    const processedData = [];
    
    console.log('=== 开始处理Excel数据 ===');
    console.log('Excel数据总行数:', data.length);
    console.log('Excel列标题:', headers);
    console.log('Excel前5行数据:', data.slice(0, 5));
    
    // 根据实际的Excel格式，识别关键列
    let provinceNameColumn = null;
    let subjectColumn = null;
    let actualTestTakersColumn = null;
    let registeredTestTakersColumn = null;
    
    // 识别列
    headers.forEach((header, index) => {
        if (header && typeof header === 'string') {
            const headerStr = String(header).trim();
            console.log(`检查列标题: "${headerStr}"`);
            
            if (headerStr.includes('省名称') || headerStr.includes('省份')) {
                provinceNameColumn = index;
                console.log(`找到省名称列: ${headerStr} -> 第${index}列`);
            } else if (headerStr.includes('科目')) {
                subjectColumn = index;
                console.log(`找到科目列: ${headerStr} -> 第${index}列`);
            } else if (headerStr.includes('实考人数')) {
                actualTestTakersColumn = index;
                console.log(`找到实考人数列: ${headerStr} -> 第${index}列`);
            } else if (headerStr.includes('应考人数')) {
                registeredTestTakersColumn = index;
                console.log(`找到应考人数列: ${headerStr} -> 第${index}列`);
            }
        }
    });
    
    console.log('列识别结果:', {
        provinceNameColumn,
        subjectColumn,
        actualTestTakersColumn,
        registeredTestTakersColumn
    });
    
    // 检查是否找到了必要的列
    if (provinceNameColumn === null) {
        console.error('未找到省名称列！');
        alert('未找到省名称列，请检查Excel格式');
        return;
    }
    if (subjectColumn === null) {
        console.error('未找到科目列！');
        alert('未找到科目列，请检查Excel格式');
        return;
    }
    if (actualTestTakersColumn === null) {
        console.error('未找到实考人数列！');
        alert('未找到实考人数列，请检查Excel格式');
        return;
    }
    
    // 按省份分组处理数据
    const provinceData = {};
    
    // 从第二行开始处理数据（跳过标题行）
    for (let i = 1; i < data.length; i++) {
        const row = data[i];
        if (!row) continue;
        
        console.log(`处理第${i}行数据:`, row);
        
        const province = String(row[provinceNameColumn] || '').trim();
        const subject = String(row[subjectColumn] || '').trim();
        const actualTestTakers = parseInt(row[actualTestTakersColumn]) || 0;
        const registeredTestTakers = parseInt(row[registeredTestTakersColumn]) || 0;
        
        console.log(`解析结果: 省份="${province}", 科目="${subject}", 实考人数=${actualTestTakers}, 应考人数=${registeredTestTakers}`);
        
        if (province && subject) {
            console.log(`处理: ${province} - ${subject} - 实考人数:${actualTestTakers} - 应考人数:${registeredTestTakers}`);
            
            if (!provinceData[province]) {
                provinceData[province] = {
                    province: province,
                    subjects: {},
                    totalCount: 0
                };
            }
            
            // 根据科目名称匹配到对应的科目批次
            let matchedSubject = null;
            if (subject.includes('中级会计实务1')) matchedSubject = '中级会计实务1';
            else if (subject.includes('中级会计实务2')) matchedSubject = '中级会计实务2';
            else if (subject.includes('中级会计实务3')) matchedSubject = '中级会计实务3';
            else if (subject.includes('财务管理1')) matchedSubject = '财务管理1';
            else if (subject.includes('财务管理2')) matchedSubject = '财务管理2';
            else if (subject.includes('财务管理3')) matchedSubject = '财务管理3';
            else if (subject.includes('经济法1')) matchedSubject = '经济法1';
            else if (subject.includes('经济法2')) matchedSubject = '经济法2';
            else if (subject.includes('经济法3')) matchedSubject = '经济法3';
            
            if (matchedSubject) {
                // 优先使用实考人数，如果为0则使用应考人数
                const count = actualTestTakers > 0 ? actualTestTakers : registeredTestTakers;
                provinceData[province].subjects[matchedSubject] = count;
                provinceData[province].totalCount += count;
                console.log(`  ${matchedSubject}: ${count}`);
            } else {
                console.log(`  未匹配到科目: ${subject}`);
            }
        } else {
            console.log(`  跳过无效数据: 省份="${province}", 科目="${subject}"`);
        }
    }
    
    console.log('按省份分组后的数据:', provinceData);
    
    // 转换为数组格式
    Object.values(provinceData).forEach(provinceInfo => {
        // 确保所有科目都有值
        const subjects = {
            '中级会计实务1': provinceInfo.subjects['中级会计实务1'] || 0,
            '中级会计实务2': provinceInfo.subjects['中级会计实务2'] || 0,
            '中级会计实务3': provinceInfo.subjects['中级会计实务3'] || 0,
            '财务管理1': provinceInfo.subjects['财务管理1'] || 0,
            '财务管理2': provinceInfo.subjects['财务管理2'] || 0,
            '财务管理3': provinceInfo.subjects['财务管理3'] || 0,
            '经济法1': provinceInfo.subjects['经济法1'] || 0,
            '经济法2': provinceInfo.subjects['经济法2'] || 0,
            '经济法3': provinceInfo.subjects['经济法3'] || 0
        };
        
        processedData.push({
            province: provinceInfo.province,
            totalCount: provinceInfo.totalCount,
            subjects: subjects
        });
    });
    
    console.log('处理完成，共处理数据:', processedData.length);
    console.log('处理后的数据:', processedData);
    console.log('=== Excel数据处理完成 ===');
    
    // 存储处理后的数据
    window.processedExcelData = processedData;
    
    // 保存数据到数据库
    saveRegistrationDataToDatabase(processedData);
    
    // 显示数据
    displayRegistrationData();
}

// 保存报名数据到数据库
async function saveRegistrationDataToDatabase(processedData) {
    try {
        console.log('开始保存数据到数据库...');
        
        // 将处理后的数据转换为数据库格式
        const dbData = [];
        processedData.forEach(provinceData => {
            Object.entries(provinceData.subjects).forEach(([subject, count]) => {
                dbData.push({
                    province: provinceData.province,
                    subject: subject,
                    actualTestTakers: count, // 使用实考人数
                    registeredTestTakers: count, // 暂时使用相同值
                    paperCount: count // 暂时使用相同值
                });
            });
        });
        
        console.log('准备保存的数据:', dbData);
        
        const response = await fetch('/api/registration-data/batch', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ data: dbData })
        });
        
        if (!response.ok) {
            throw new Error('保存数据失败: ' + response.status);
        }
        
        const result = await response.json();
        console.log('数据保存成功:', result);
        // 移除弹窗提示
        
    } catch (error) {
        console.error('保存数据到数据库失败:', error);
        alert('保存数据失败: ' + error.message);
    }
}

// 将数据库数据转换为处理后的格式
function convertDbDataToProcessedFormat(dbData) {
    console.log('convertDbDataToProcessedFormat 输入数据:', dbData);
    const provinceData = {};
    
    dbData.forEach(item => {
        // 跳过代理省份的数据（isProxy为true的数据）
        if (item.isProxy) {
            console.log(`跳过代理省份数据: ${item.province} - ${item.subject}`);
            return;
        }
        
        const province = item.province;
        const subject = item.subject;
        const count = item.actualTestTakers || 0;
        
        console.log(`处理: ${province} - ${subject} = ${count}`);
        
        if (!provinceData[province]) {
            provinceData[province] = {
                province: province,
                subjects: {
                    '中级会计实务1': 0,
                    '中级会计实务2': 0,
                    '中级会计实务3': 0,
                    '财务管理1': 0,
                    '财务管理2': 0,
                    '财务管理3': 0,
                    '经济法1': 0,
                    '经济法2': 0,
                    '经济法3': 0
                },
                totalCount: 0
            };
        }
        
        if (provinceData[province].subjects.hasOwnProperty(subject)) {
            provinceData[province].subjects[subject] = count;
            provinceData[province].totalCount += count;
            console.log(`设置 ${province}.${subject} = ${count}`);
        } else {
            console.warn(`未知的科目批次: ${subject}`);
        }
    });
    
    const result = Object.values(provinceData);
    console.log('convertDbDataToProcessedFormat 输出数据:', result);
    return result;
}

// 显示报名数据 - 动态从Excel读取
function displayRegistrationData() {
    const tbody = document.getElementById('registration-data-body');
    if (tbody) {
        // 检查是否有处理后的Excel数据
        if (window.processedExcelData && window.processedExcelData.length > 0) {
            // 显示从Excel读取的数据
            let html = '';
            window.processedExcelData.forEach((item, index) => {
                // 使用Excel中的实际科目批次数据
                const subjects = item.subjects;
                const total = item.totalCount;
                
                html += `
                    <tr>
                        <td>${index + 1}</td>
                        <td>${item.province}</td>
                        <td>${(subjects['中级会计实务1'] || 0).toLocaleString()}</td>
                        <td>${(subjects['中级会计实务2'] || 0).toLocaleString()}</td>
                        <td>${(subjects['中级会计实务3'] || 0).toLocaleString()}</td>
                        <td>${(subjects['财务管理1'] || 0).toLocaleString()}</td>
                        <td>${(subjects['财务管理2'] || 0).toLocaleString()}</td>
                        <td>${(subjects['财务管理3'] || 0).toLocaleString()}</td>
                        <td>${(subjects['经济法1'] || 0).toLocaleString()}</td>
                        <td>${(subjects['经济法2'] || 0).toLocaleString()}</td>
                        <td>${(subjects['经济法3'] || 0).toLocaleString()}</td>
                        <td>${total.toLocaleString()}</td>
                    </tr>
                `;
            });
            
            tbody.innerHTML = html;
        } else {
            // 显示空状态
            tbody.innerHTML = `
                <tr>
                    <td colspan="11" class="text-center text-muted py-4">
                        <i class="bi bi-inbox" style="font-size: 2rem;"></i>
                        <p class="mt-2 mb-0">暂无数据，请点击"加载数据"按钮导入Excel文件</p>
                    </td>
                </tr>
            `;
        }
    }
}

// 生成分配方案 - 完整版本
async function generateAllocation() {
    console.log('=== 开始生成分配方案 ===');
    console.log('函数开始执行...');
    
    try {
        // 从数据库获取报名数据
        console.log('从数据库获取报名数据...');
        const registrationDataResponse = await fetch('/api/registration-data');
        if (!registrationDataResponse.ok) {
            throw new Error('获取报名数据失败: ' + registrationDataResponse.status);
        }
        const registrationDataResult = await registrationDataResponse.json();
        const dbRegistrationData = registrationDataResult.data || [];
        
        if (dbRegistrationData.length === 0) {
            console.warn('数据库中没有报名数据');
            alert('请先加载Excel数据！');
            return;
        }
        console.log('从数据库获取到报名数据，条数:', dbRegistrationData.length);
        
        // 将数据库数据转换为处理后的格式
        const processedData = convertDbDataToProcessedFormat(dbRegistrationData);
        console.log('转换后的数据:', processedData);
        
        // 获取评卷点配置
        console.log('获取评卷点配置...');
        const gradingPointsResponse = await fetch('/api/grading-points');
        if (!gradingPointsResponse.ok) {
            throw new Error('获取评卷点配置失败: ' + gradingPointsResponse.status);
        }
        const gradingPointsResult = await gradingPointsResponse.json();
        console.log('评卷点API返回结果:', gradingPointsResult);
        
        const allGradingPoints = gradingPointsResult.data || gradingPointsResult;
        console.log('所有评卷点数据:', allGradingPoints);
        
        const gradingPoints = allGradingPoints.filter(gp => gp.isGradingPoint);
        console.log('过滤后的评卷点数量:', gradingPoints.length);
        console.log('评卷点详情:', gradingPoints);
        
        if (!gradingPoints || gradingPoints.length === 0) {
            console.error('没有找到有效的评卷点配置，所有数据:', allGradingPoints);
            throw new Error('没有找到有效的评卷点配置，请检查评卷点设置');
        }
        
        // 获取科目配置
        console.log('获取科目配置...');
        const subjectsResponse = await fetch('/api/subjects');
        if (!subjectsResponse.ok) {
            throw new Error('获取科目配置失败: ' + subjectsResponse.status);
        }
        const subjectsResult = await subjectsResponse.json();
        const subjects = subjectsResult.data || subjectsResult;
        console.log('科目数量:', subjects.length);
        console.log('科目详情:', subjects);
        
        if (!subjects || subjects.length === 0) {
            throw new Error('没有找到有效的科目配置');
        }
        
        // 执行真正的分配算法
        console.log('开始执行分配算法...');
        console.log('评卷点:', gradingPoints);
        console.log('科目配置:', subjects);
        console.log('Excel数据:', window.processedExcelData);
        
        // 执行分配算法
        console.log('调用executeAllocationAlgorithm...');
        console.log('传递给executeAllocationAlgorithm的参数:');
        console.log('- dbRegistrationData长度:', dbRegistrationData.length);
        console.log('- gradingPoints长度:', gradingPoints.length);
        console.log('- subjects长度:', subjects.length);
        
        const allocationResult = executeAllocationAlgorithm(dbRegistrationData, gradingPoints, subjects);
        console.log('分配算法执行完成:', allocationResult);
        
        if (!allocationResult) {
            console.error('分配算法返回了null或undefined');
            return null;
        }
        
        // 显示分配结果
        console.log('调用displayAllocationTable...');
        displayAllocationTable(allocationResult);
        console.log('displayAllocationTable调用完成');
        
        // 切换到分配结果页面
        console.log('调用switchSection...');
        switchSection('grading-report');
        console.log('switchSection调用完成');
        
        console.log('=== 生成分配方案完成 ===');
        console.log('返回结果:', allocationResult);
        return allocationResult;
        
    } catch (error) {
        console.error('=== 生成分配方案失败 ===');
        console.error('错误类型:', error.constructor.name);
        console.error('错误消息:', error.message);
        console.error('错误堆栈:', error.stack);
        
        // 强制显示详细错误信息
        alert(`生成分配方案失败:\n错误类型: ${error.constructor.name}\n错误消息: ${error.message}\n错误位置: ${error.stack ? error.stack.split('\n')[1] : '未知'}`);
    }
}

// 执行分配算法 - 简化版本，先确保基础数据正确
function executeAllocationAlgorithm(registrationData, gradingPoints, subjects) {
    console.log('=== 开始执行分配算法 ===');
    console.log('注册数据长度:', registrationData ? registrationData.length : 'undefined');
    console.log('评卷点长度:', gradingPoints ? gradingPoints.length : 'undefined');
    console.log('科目配置长度:', subjects ? subjects.length : 'undefined');
    
    // 验证参数
    if (!gradingPoints || !Array.isArray(gradingPoints)) {
        console.error('gradingPoints参数无效:', gradingPoints);
        alert(`gradingPoints参数无效: ${typeof gradingPoints} - ${gradingPoints}`);
        throw new Error('gradingPoints is not defined or invalid');
    }
    
    if (!subjects || !Array.isArray(subjects)) {
        console.error('subjects参数无效:', subjects);
        alert(`subjects参数无效: ${typeof subjects} - ${subjects}`);
        throw new Error('subjects is not defined or invalid');
    }
    
    console.log('评卷点详情:', gradingPoints);
    console.log('科目配置详情:', subjects);

    // 1. 计算各科目批次的工作量 (Total for all provinces for each batch)
    const subjectWorkloads = calculateSubjectWorkloads(registrationData, subjects);
    console.log('科目工作量计算结果:', subjectWorkloads);

    // 2. 处理代评省份 (This function currently just returns the input data, needs to be implemented)
    const processedData = processProxyProvinces(registrationData); // This is the data we need for individual cells
    console.log('处理代评省份后的数据:', processedData);

    // 3. 计算各省份的自身总工作量 (包括非评卷点省份)
    const provinceTotalWorkloads = {};
    processedData.forEach(pData => { // Iterate over all processed provinces
        const provinceName = pData.province;
        let totalPapers = 0;
        let totalConvertedWorkload = 0;

        if (pData.subjects) {
            Object.entries(pData.subjects).forEach(([subjectBatch, count]) => {
                if (count > 0) {
                    // 根据科目批次名称找到对应的科目配置
                    let baseSubjectName = '';
                    if (subjectBatch.includes('中级会计实务')) {
                        baseSubjectName = '中级会计实务';
                    } else if (subjectBatch.includes('财务管理')) {
                        baseSubjectName = '财务管理';
                    } else if (subjectBatch.includes('经济法')) {
                        baseSubjectName = '经济法';
                    }
                    
                    const subjectConfig = subjects.find(s => s.subjectName === baseSubjectName);
                    const coefficient = subjectConfig ? subjectConfig.workloadCoefficient : 1;
                    
                    totalPapers += count;
                    totalConvertedWorkload += Math.round(count * coefficient);
                    
                    console.log(`${provinceName} - ${subjectBatch}: ${count} × ${coefficient} = ${Math.round(count * coefficient)}`);
                }
            });
        }
        provinceTotalWorkloads[provinceName] = {
            totalPapers: totalPapers,
            totalConvertedWorkload: totalConvertedWorkload
        };
        
        console.log(`${provinceName} 总计: 试卷数量=${totalPapers}, 折算工作量=${totalConvertedWorkload}`);
    });
    console.log('各省份自身总工作量:', provinceTotalWorkloads);

    // 4. 执行工作量分配算法
    console.log('开始执行工作量分配算法...');
    console.log('调用generateAllocationPlans...');
    const allocationPlans = generateAllocationPlans(subjectWorkloads, gradingPoints, subjects, processedData, provinceTotalWorkloads);
    console.log('生成的分配方案数量:', allocationPlans.length);
    console.log('分配方案详情:', allocationPlans);
    
    // 5. 选择最佳方案
    const bestPlan = selectBestPlan(allocationPlans);
    console.log('最佳方案:', bestPlan);
    
    // 添加调试信息
    if (bestPlan) {
        console.log('最佳方案的分配详情:');
        Object.entries(bestPlan.allocations).forEach(([provinceName, allocation]) => {
            console.log(`${provinceName}: 科目=${allocation.allocatedSubject}, 批次=${allocation.allocatedBatches.join(',')}, 工作量=${allocation.allocatedWorkload}`);
        });
        console.log('最佳方案的评卷区域:');
        Object.entries(bestPlan.gradingAreas).forEach(([batch, gradingPoints]) => {
            console.log(`${batch}: ${gradingPoints.join(',')}`);
        });
    }
    
    // 如果没有生成任何方案，创建一个默认方案
    if (!bestPlan || Object.keys(bestPlan.allocations || {}).length === 0) {
        console.log('没有生成有效方案，创建默认分配方案');
        
        // 创建一个简单的测试分配方案
        const testPlan = {
            planIndex: 0,
            allocations: {},
            score: 100,
            gradingAreas: {}
        };
        
            // 按照您的思想实现智能分配算法
    console.log('开始按照您的思想实现智能分配算法...');
    
    // 1. 按科目分组批次
    const subjectGroups = {
        '中级会计实务': ['中级会计实务1', '中级会计实务2', '中级会计实务3'],
        '财务管理': ['财务管理1', '财务管理2', '财务管理3'],
        '经济法': ['经济法1', '经济法2', '经济法3']
    };
    
    // 2. 获取所有评卷点的优先级信息
    const gradingPointPriorities = {};
    gradingPoints.forEach(gp => {
        const advantageousSubjects = parseSubjects(gp.advantageousSubjects || '');
        const forbiddenSubjects = parseSubjects(gp.forbiddenSubjects || '');
        
        // 解析优先级（假设格式为"科目1(1),科目2(2)"）
        const priorities = {};
        advantageousSubjects.forEach(subject => {
            // 简单解析，实际可能需要更复杂的解析逻辑
            if (subject.includes('经济法')) {
                priorities['经济法'] = 1; // 假设经济法优先级为1
            } else if (subject.includes('财务管理')) {
                priorities['财务管理'] = 2; // 假设财务管理优先级为2
            } else if (subject.includes('中级会计实务')) {
                priorities['中级会计实务'] = 3; // 假设中级会计实务优先级为3
            }
        });
        
        gradingPointPriorities[gp.provinceName] = {
            priorities,
            forbiddenSubjects,
            gradingPoint: gp
        };
    });
    
    console.log('评卷点优先级信息:', gradingPointPriorities);
    
    // 3. 第一步：固定福建省只评财务管理
    const fujianGradingPoint = gradingPoints.find(gp => gp.provinceName === '福建省');
    if (fujianGradingPoint) {
        console.log('第一步：固定福建省只评财务管理');
        const fujianAllocation = allocateSubjectToGradingPoint(
            fujianGradingPoint, 
            '财务管理', 
            subjectGroups['财务管理'], 
            subjectWorkloads, 
            provinceTotalWorkloads[fujianGradingPoint.provinceName]?.totalConvertedWorkload || 0,
            processedData
        );
        if (fujianAllocation) {
            testPlan.allocations[fujianGradingPoint.provinceName] = fujianAllocation;
            updateGradingAreas(testPlan, fujianAllocation);
            console.log(`福建省分配完成: ${fujianAllocation.allocatedBatches.join(',')}`);
        }
    }
    
    // 4. 第二步：处理经济法（北京优先级最高）
    console.log('第二步：处理经济法科目');
    const availableForEconomicLaw = gradingPoints.filter(gp => 
        gp.provinceName !== '福建省' && 
        !testPlan.allocations[gp.provinceName] &&
        !gradingPointPriorities[gp.provinceName].forbiddenSubjects.includes('经济法')
    );
    
    // 按优先级排序
    availableForEconomicLaw.sort((a, b) => {
        const aPriority = gradingPointPriorities[a.provinceName].priorities['经济法'] || 999;
        const bPriority = gradingPointPriorities[b.provinceName].priorities['经济法'] || 999;
        return aPriority - bPriority;
    });
    
    console.log('经济法可用评卷点（按优先级排序）:', availableForEconomicLaw.map(gp => gp.provinceName));
    
    // 为经济法找到最优的评卷点组合
    const economicLawAllocation = findOptimalSubjectAllocation(
        '经济法',
        availableForEconomicLaw,
        subjectGroups['经济法'],
        subjectWorkloads,
        provinceTotalWorkloads,
        processedData
    );
    
    // 应用经济法分配结果
    Object.entries(economicLawAllocation).forEach(([provinceName, allocation]) => {
        testPlan.allocations[provinceName] = allocation;
        updateGradingAreas(testPlan, allocation);
        console.log(`${provinceName} 分配经济法: ${allocation.allocatedBatches.join(',')}`);
    });
    
    // 5. 第三步：处理财务管理（剩余评卷点）
    console.log('第三步：处理财务管理科目');
    const availableForFinancialManagement = gradingPoints.filter(gp => 
        gp.provinceName !== '福建省' && 
        !testPlan.allocations[gp.provinceName] &&
        !gradingPointPriorities[gp.provinceName].forbiddenSubjects.includes('财务管理')
    );
    
    // 按优先级排序
    availableForFinancialManagement.sort((a, b) => {
        const aPriority = gradingPointPriorities[a.provinceName].priorities['财务管理'] || 999;
        const bPriority = gradingPointPriorities[b.provinceName].priorities['财务管理'] || 999;
        return aPriority - bPriority;
    });
    
    console.log('财务管理可用评卷点（按优先级排序）:', availableForFinancialManagement.map(gp => gp.provinceName));
    
    // 为财务管理找到最优的评卷点组合
    const financialManagementAllocation = findOptimalSubjectAllocation(
        '财务管理',
        availableForFinancialManagement,
        subjectGroups['财务管理'],
        subjectWorkloads,
        provinceTotalWorkloads,
        processedData
    );
    
    // 应用财务管理分配结果
    Object.entries(financialManagementAllocation).forEach(([provinceName, allocation]) => {
        testPlan.allocations[provinceName] = allocation;
        updateGradingAreas(testPlan, allocation);
        console.log(`${provinceName} 分配财务管理: ${allocation.allocatedBatches.join(',')}`);
    });
    
    // 6. 第四步：处理中级会计实务（剩余评卷点）
    console.log('第四步：处理中级会计实务科目');
    const availableForAccounting = gradingPoints.filter(gp => 
        !testPlan.allocations[gp.provinceName] &&
        !gradingPointPriorities[gp.provinceName].forbiddenSubjects.includes('中级会计实务')
    );
    
    console.log('中级会计实务可用评卷点:', availableForAccounting.map(gp => gp.provinceName));
    
    // 为中级会计实务找到最优的评卷点组合
    const accountingAllocation = findOptimalSubjectAllocation(
        '中级会计实务',
        availableForAccounting,
        subjectGroups['中级会计实务'],
        subjectWorkloads,
        provinceTotalWorkloads,
        processedData
    );
    
    // 应用中级会计实务分配结果
    Object.entries(accountingAllocation).forEach(([provinceName, allocation]) => {
        testPlan.allocations[provinceName] = allocation;
        updateGradingAreas(testPlan, allocation);
        console.log(`${provinceName} 分配中级会计实务: ${allocation.allocatedBatches.join(',')}`);
    });
    
    // 添加调试信息
    console.log('=== 测试分配方案详情 ===');
    Object.entries(testPlan.allocations).forEach(([provinceName, allocation]) => {
        console.log(`${provinceName}: 科目=${allocation.allocatedSubject}, 批次=${allocation.allocatedBatches.join(',')}, 工作量=${allocation.allocatedWorkload}`);
    });
    console.log('评卷区域分配:');
    Object.entries(testPlan.gradingAreas).forEach(([batch, gradingPoints]) => {
        console.log(`${batch}: ${gradingPoints.join(',')}`);
    });
        
        console.log('测试方案:', testPlan);
        return {
            subjectWorkloads,
            allocationPlans: [testPlan],
            bestPlan: testPlan,
            gradingPoints,
            subjects,
            provinceTotalWorkloads,
            processedData
        };
    }

    return {
        subjectWorkloads, // Total for each batch (all provinces combined)
        allocationPlans, // 所有分配方案
        bestPlan, // 最佳方案
        gradingPoints, // List of grading points
        subjects, // List of subjects
        provinceTotalWorkloads, // Total workload for each province (all subjects combined)
        processedData // Detailed data per province per subject batch (from Excel/DB)
    };
}

// 获取科目系数
function getSubjectCoefficient(baseSubject, subjects) {
    const subject = subjects.find(s => s.subjectName.includes(baseSubject));
    if (subject) {
        return subject.workloadCoefficient;
    }
    
    // 默认系数
    const defaultCoefficients = {
        '中级会计实务': 1.2,
        '财务管理': 0.6,
        '经济法': 1.1
    };
    
    return defaultCoefficients[baseSubject] || 1.0;
}

// 计算科目工作量 - 完整实现
function calculateSubjectWorkloads(registrationData, subjects) {
    console.log('计算科目工作量，输入:', { registrationData, subjects });
    const subjectWorkloads = {};
    
    // 科目系数映射
    const coefficients = {};
    subjects.forEach(subject => {
        if (subject.subjectName.includes('中级会计实务')) {
            coefficients['中级会计实务'] = subject.workloadCoefficient;
        } else if (subject.subjectName.includes('财务管理')) {
            coefficients['财务管理'] = subject.workloadCoefficient;
        } else if (subject.subjectName.includes('经济法')) {
            coefficients['经济法'] = subject.workloadCoefficient;
        }
    });
    
    console.log('科目系数映射:', coefficients);
    
    // 默认系数
    const defaultCoefficients = {
        '中级会计实务': 1.2,
        '财务管理': 0.6,
        '经济法': 1.1
    };
    
    // 计算每个科目批次的工作量
    const subjectBatches = ['中级会计实务1', '中级会计实务2', '中级会计实务3', 
                           '财务管理1', '财务管理2', '财务管理3',
                           '经济法1', '经济法2', '经济法3'];
    
    subjectBatches.forEach(subjectName => {
        const baseSubject = subjectName.replace(/[0-9]/g, '');
        const coefficient = coefficients[baseSubject] || defaultCoefficients[baseSubject];
        
        let totalPapers = 0;
        const provinceWorkloads = {};
        
        registrationData.forEach(province => {
            const papers = (province.subjects && province.subjects[subjectName]) || 0;
            const workload = papers * coefficient;
            
            totalPapers += papers;
            provinceWorkloads[province.province] = {
                papers: papers,
                workload: Math.round(workload)
            };
        });
        
        subjectWorkloads[subjectName] = {
            totalPapers: totalPapers,
            totalWorkload: Math.round(totalPapers * coefficient),
            coefficient: coefficient,
            provinceWorkloads: provinceWorkloads
        };
        
        console.log(`${subjectName} - 总试卷数: ${totalPapers}, 系数: ${coefficient}, 总工作量: ${totalPapers * coefficient}`);
    });
    
    console.log('科目工作量计算结果:', subjectWorkloads);
    return subjectWorkloads;
}

// 处理代理省份 - 处理扁平化的数据库记录
function processProxyProvinces(registrationData) {
    const processedData = [...registrationData];
    const proxyProvinces = ['内蒙', '新疆', '西藏', '青海', '宁夏', '兵团'];
    
    console.log('开始处理四川代评省份...');
    
    // 按科目分组处理
    const subjects = [...new Set(processedData.map(p => p.subject))];
    
    subjects.forEach(subject => {
        // 找到四川的该科目记录
        const sichuanRecord = processedData.find(p => p.province === '四川' && p.subject === subject);
        
        if (sichuanRecord) {
            console.log(`处理科目 ${subject} 的四川数据`);
            let totalAdded = 0;
            
            // 将代评省份的数据加到四川
            proxyProvinces.forEach(proxyProvince => {
                const proxyRecord = processedData.find(p => p.province === proxyProvince && p.subject === subject);
                if (proxyRecord) {
                    const proxyPapers = proxyRecord.actualTestTakers || 0;
                    const proxyRegistered = proxyRecord.registeredTestTakers || 0;
                    const proxyPaperCount = proxyRecord.paperCount || 0;
                    
                    console.log(`将${proxyProvince}的${subject}数据加到四川: ${proxyPapers} 试卷`);
                    
                    // 累加到四川的数据
                    sichuanRecord.actualTestTakers += proxyPapers;
                    sichuanRecord.registeredTestTakers += proxyRegistered;
                    sichuanRecord.paperCount += proxyPaperCount;
                    
                    totalAdded += proxyPapers;
                    
                    // 标记代评省份记录为已处理
                    proxyRecord.isProxy = true;
                }
            });
            
            console.log(`四川 ${subject} 总计增加了 ${totalAdded} 试卷，现在总数为 ${sichuanRecord.actualTestTakers}`);
        }
    });
    
    return processedData;
}

// 生成分配方案 - 智能分配算法
function generateAllocationPlans(subjectWorkloads, gradingPoints, subjects, processedData, provinceTotalWorkloads) {
    console.log('=== 开始智能分配算法 ===');
    console.log('输入参数:', { subjectWorkloads, gradingPoints, subjects, processedData, provinceTotalWorkloads });
    
    const plans = [];
    
    // 生成多个分配方案
    for (let i = 0; i < 5; i++) {
        console.log(`生成第${i + 1}个分配方案`);
        const plan = generateSinglePlan(subjectWorkloads, gradingPoints, subjects, processedData, provinceTotalWorkloads, i);
        if (plan && Object.keys(plan.allocations).length > 0) {
            plan.score = calculatePlanScore(plan, provinceTotalWorkloads);
            plans.push(plan);
            console.log(`方案${i + 1}完成，评分: ${plan.score}`);
        }
    }
    
    console.log(`生成了${plans.length}个有效方案`);
    return plans;
}

// 生成单个分配方案
function generateSinglePlan(subjectWorkloads, gradingPoints, subjects, processedData, provinceTotalWorkloads, planIndex) {
    console.log(`生成第${planIndex + 1}个方案`);
    
    const plan = {
        planIndex: planIndex,
        allocations: {},
        score: 0,
        gradingAreas: {}
    };
    
    // 按科目分组批次
    const subjectGroups = {
        '中级会计实务': ['中级会计实务1', '中级会计实务2', '中级会计实务3'],
        '财务管理': ['财务管理1', '财务管理2', '财务管理3'],
        '经济法': ['经济法1', '经济法2', '经济法3']
    };
    
    // 计算每个评卷点的自身工作量
    const selfWorkloads = {};
    gradingPoints.forEach(gp => {
        selfWorkloads[gp.provinceName] = provinceTotalWorkloads[gp.provinceName]?.totalConvertedWorkload || 0;
    });
    
    console.log('各评卷点自身工作量:', selfWorkloads);
    
    // 为每个评卷点分配科目和批次
    const availableBatches = { ...subjectGroups };
    const allocatedGradingPoints = new Set();
    
    // 特殊处理：福建省只分配财务管理
    const fujianGradingPoint = gradingPoints.find(gp => gp.provinceName === '福建省');
    if (fujianGradingPoint) {
        const fujianAllocation = allocateSubjectToGradingPoint(
            fujianGradingPoint, 
            '财务管理', 
            availableBatches, 
            subjectWorkloads, 
            selfWorkloads[fujianGradingPoint.provinceName],
            processedData,
            plan
        );
        if (fujianAllocation) {
            plan.allocations[fujianGradingPoint.provinceName] = fujianAllocation;
            allocatedGradingPoints.add(fujianGradingPoint.provinceName);
            updateGradingAreas(plan, fujianAllocation);
            removeAllocatedBatches(availableBatches, fujianAllocation.allocatedBatches);
        }
    }
    
    // 为其他评卷点分配科目
    gradingPoints.forEach(gradingPoint => {
        if (gradingPoint.provinceName === '福建省' || allocatedGradingPoints.has(gradingPoint.provinceName)) {
            return; // 已处理
        }
        
        const allocation = allocateSubjectToGradingPoint(
            gradingPoint,
            null, // 自动选择科目
            availableBatches,
            subjectWorkloads,
            selfWorkloads[gradingPoint.provinceName],
            processedData,
            plan
        );
        
        if (allocation) {
            plan.allocations[gradingPoint.provinceName] = allocation;
            allocatedGradingPoints.add(gradingPoint.provinceName);
            updateGradingAreas(plan, allocation);
            removeAllocatedBatches(availableBatches, allocation.allocatedBatches);
        }
    });
    
    console.log(`方案${planIndex + 1}完成，分配了${Object.keys(plan.allocations).length}个评卷点`);
    return plan;
}

// 为评卷点分配科目
function allocateSubjectToGradingPoint(gradingPoint, forcedSubject, availableBatches, subjectWorkloads, selfWorkload, processedData) {
    console.log(`为${gradingPoint.provinceName}分配科目，自身工作量: ${selfWorkload}`);
    
    // 获取优势科目和禁评科目
    const advantageousSubjects = parseSubjects(gradingPoint.advantageousSubjects || '');
    const forbiddenSubjects = parseSubjects(gradingPoint.forbiddenSubjects || '');
    
    console.log(`${gradingPoint.provinceName} 优势科目: ${advantageousSubjects.join(', ')}, 禁评科目: ${forbiddenSubjects.join(', ')}`);
    
    // 确定要分配的科目
    let targetSubject = forcedSubject;
    if (!targetSubject) {
        // 按优先级选择科目：中级会计实务 > 财务管理 > 经济法
        const subjectPriority = ['中级会计实务', '财务管理', '经济法'];
        for (const subject of subjectPriority) {
            if (advantageousSubjects.includes(subject) && 
                !forbiddenSubjects.includes(subject) && 
                availableBatches[subject] && 
                availableBatches[subject].length > 0) {
                targetSubject = subject;
                break;
            }
        }
    }
    
    if (!targetSubject || !availableBatches[targetSubject]) {
        console.log(`${gradingPoint.provinceName} 没有可分配的科目`);
        return null;
    }
    
    console.log(`${gradingPoint.provinceName} 选择科目: ${targetSubject}`);
    
    // 分配批次
    const allocatedBatches = selectBatchesForAllocation(
        availableBatches[targetSubject],
        subjectWorkloads,
        selfWorkload,
        gradingPoint.provinceName,
        processedData
    );
    
    if (allocatedBatches.length === 0) {
        console.log(`${gradingPoint.provinceName} 没有分配到批次`);
        return null;
    }
    
    // 计算分配的工作量
    let allocatedWorkload = 0;
    allocatedBatches.forEach(batch => {
        const batchWorkload = subjectWorkloads[batch];
        if (batchWorkload && batchWorkload.provinceWorkloads) {
            const provinceWorkload = batchWorkload.provinceWorkloads[gradingPoint.provinceName];
            if (provinceWorkload) {
                allocatedWorkload += provinceWorkload.workload || 0;
            }
        }
    });
    
    const ratio = selfWorkload > 0 ? (allocatedWorkload / selfWorkload) : 0;
    
    console.log(`${gradingPoint.provinceName} 分配完成: 科目=${targetSubject}, 批次=${allocatedBatches.join(',')}, 工作量=${allocatedWorkload}, 比例=${(ratio * 100).toFixed(1)}%`);
    
    return {
        gradingPoint: gradingPoint,
        allocatedSubject: targetSubject,
        allocatedBatches: allocatedBatches,
        allocatedWorkload: allocatedWorkload,
        selfWorkload: selfWorkload,
        ratio: ratio,
        targetRatio: getTargetRatio(targetSubject)
    };
}

// 选择批次进行分配 - 实现拼凑逻辑
function selectBatchesForAllocation(batches, subjectWorkloads, targetWorkload, gradingPointName, processedData) {
    console.log(`为${gradingPointName}选择批次，目标工作量: ${targetWorkload}`);
    
    const selectedBatches = [];
    let currentWorkload = 0;
    
    // 计算每个批次的该评卷点工作量
    const batchWorkloads = batches.map(batch => {
        const batchWorkload = subjectWorkloads[batch];
        let workload = 0;
        
        if (batchWorkload && batchWorkload.provinceWorkloads) {
            const provinceWorkload = batchWorkload.provinceWorkloads[gradingPointName];
            if (provinceWorkload) {
                workload = provinceWorkload.workload || 0;
            }
        }
        
        return { batch, workload };
    }).filter(item => item.workload > 0);
    
    console.log(`${gradingPointName} 可用批次:`, batchWorkloads);
    
    // 按工作量从大到小排序
    batchWorkloads.sort((a, b) => b.workload - a.workload);
    
    // 选择批次，目标95%-105%
    for (const { batch, workload } of batchWorkloads) {
        if (selectedBatches.length >= 2) break; // 最多2个批次
        
        const newTotalWorkload = currentWorkload + workload;
        const ratio = newTotalWorkload / targetWorkload;
        
        if (ratio <= 1.05) { // 不超过105%
            selectedBatches.push(batch);
            currentWorkload = newTotalWorkload;
            console.log(`选择批次${batch}，工作量: ${workload}，累计: ${currentWorkload}，比例: ${(ratio * 100).toFixed(1)}%`);
            
            if (ratio >= 0.95) { // 达到95%就停止
                break;
            }
        }
    }
    
    console.log(`${gradingPointName} 最终选择批次: ${selectedBatches.join(',')}, 总工作量: ${currentWorkload}`);
    return selectedBatches;
}

// 为科目找到最优的评卷点组合
function findOptimalSubjectAllocation(subject, availableGradingPoints, batches, subjectWorkloads, provinceTotalWorkloads, processedData) {
    console.log(`为${subject}寻找最优评卷点组合，可用评卷点: ${availableGradingPoints.map(gp => gp.provinceName).join(',')}`);
    
    const allocations = {};
    
    // 简单策略：为每个评卷点分配一个批次
    availableGradingPoints.forEach((gp, index) => {
        if (index < batches.length) {
            const batch = batches[index];
            const allocation = allocateSubjectToGradingPoint(
                gp,
                subject,
                [batch], // 只分配一个批次
                subjectWorkloads,
                provinceTotalWorkloads[gp.provinceName]?.totalConvertedWorkload || 0,
                processedData
            );
            
            if (allocation) {
                allocations[gp.provinceName] = allocation;
                console.log(`${gp.provinceName} 分配 ${subject} 批次 ${batch}`);
            }
        }
    });
    
    return allocations;
}

// 计算方案评分
function calculatePlanScore(plan, provinceTotalWorkloads) {
    let totalScore = 0;
    let validAllocations = 0;
    
    Object.entries(plan.allocations).forEach(([provinceName, allocation]) => {
        const targetWorkload = provinceTotalWorkloads[provinceName]?.totalConvertedWorkload || 0;
        const allocatedWorkload = allocation.allocatedWorkload || 0;
        
        if (targetWorkload > 0) {
            const ratio = allocatedWorkload / targetWorkload;
            
            let score = 0;
            if (ratio >= 0.95 && ratio <= 1.05) {
                score = 100 - Math.abs(ratio - 1) * 100; // 在目标范围内
            } else if (ratio > 0.8 && ratio < 1.2) {
                score = 50 - Math.abs(ratio - 1) * 50; // 在可接受范围内
            }
            
            totalScore += score;
            validAllocations++;
            
            console.log(`${provinceName}: 比例=${ratio.toFixed(3)}, 评分=${score.toFixed(1)}`);
        }
    });
    
    const finalScore = validAllocations > 0 ? totalScore / validAllocations : 0;
    console.log(`最终评分: ${finalScore.toFixed(1)}`);
    return finalScore;
}

// 生成单个分配方案 - 智能分配算法
function generateSingleAllocationPlan(subjectGroups, subjectWorkloads, gradingPoints, subjects, processedData, provinceTotalWorkloads, planIndex) {
    console.log(`生成第${planIndex + 1}个智能分配方案`);
    
    const plan = {
        planIndex: planIndex,
        allocations: {},
        score: 0,
        gradingAreas: {} // 存储每个科目批次的评卷区域
    };
    
    // 为每个评卷点分配科目和批次
    const availableBatches = { ...subjectGroups };
    const allocatedGradingPoints = new Set();
    
    // 第一步：特殊处理福建省（只分配财务管理）
    const fujianGradingPoint = gradingPoints.find(gp => gp.provinceName === '福建省');
    if (fujianGradingPoint && availableBatches['财务管理'] && availableBatches['财务管理'].length > 0) {
        console.log('特殊处理福建省，只分配财务管理');
        const fujianAllocation = allocateSubjectToGradingPoint(fujianGradingPoint, availableBatches, subjectWorkloads, provinceTotalWorkloads, '财务管理', planIndex);
        if (fujianAllocation) {
            plan.allocations[fujianGradingPoint.provinceName] = fujianAllocation;
            allocatedGradingPoints.add(fujianGradingPoint.provinceName);
            
            // 更新评卷区域
            fujianAllocation.allocatedBatches.forEach(batch => {
                if (!plan.gradingAreas[batch]) {
                    plan.gradingAreas[batch] = [];
                }
                plan.gradingAreas[batch].push(fujianGradingPoint.provinceName);
            });
            
            // 从可用批次中移除已分配的批次
            availableBatches['财务管理'] = availableBatches['财务管理'].filter(batch => 
                !fujianAllocation.allocatedBatches.includes(batch)
            );
        }
    }
    
    // 第二步：按优势科目优先级分配
    // 创建评卷点优先级列表（按优势科目数量排序）
    const prioritizedGradingPoints = gradingPoints
        .filter(gp => !allocatedGradingPoints.has(gp.provinceName))
        .map(gp => {
            const advantageousSubjects = parseSubjects(gp.advantageousSubjects || '');
            const forbiddenSubjects = parseSubjects(gp.forbiddenSubjects || '');
            return {
                ...gp,
                advantageousSubjects,
                forbiddenSubjects,
                priorityScore: advantageousSubjects.length // 优势科目越多，优先级越高
            };
        })
        .sort((a, b) => b.priorityScore - a.priorityScore);
    
    console.log('评卷点优先级排序:', prioritizedGradingPoints.map(gp => `${gp.provinceName}(${gp.priorityScore})`));
    
    // 为每个评卷点分配科目
    prioritizedGradingPoints.forEach(gradingPoint => {
        if (allocatedGradingPoints.has(gradingPoint.provinceName)) {
            return; // 已分配
        }
        
        console.log(`为${gradingPoint.provinceName}分配科目，优势科目: ${gradingPoint.advantageousSubjects.join(', ')}, 禁评科目: ${gradingPoint.forbiddenSubjects.join(', ')}`);
        
        const allocation = allocateSubjectToGradingPoint(gradingPoint, availableBatches, subjectWorkloads, provinceTotalWorkloads, null, planIndex);
        if (allocation) {
            plan.allocations[gradingPoint.provinceName] = allocation;
            allocatedGradingPoints.add(gradingPoint.provinceName);
            
            // 更新评卷区域
            allocation.allocatedBatches.forEach(batch => {
                if (!plan.gradingAreas[batch]) {
                    plan.gradingAreas[batch] = [];
                }
                plan.gradingAreas[batch].push(gradingPoint.provinceName);
            });
            
            // 从可用批次中移除已分配的批次
            const allocatedSubject = allocation.allocatedSubject;
            if (availableBatches[allocatedSubject]) {
                availableBatches[allocatedSubject] = availableBatches[allocatedSubject].filter(batch => 
                    !allocation.allocatedBatches.includes(batch)
                );
            }
            
            console.log(`${gradingPoint.provinceName}分配完成: ${allocation.allocatedSubject} (${allocation.allocatedBatches.join(', ')})`);
        } else {
            console.log(`${gradingPoint.provinceName}分配失败，没有合适的科目`);
        }
    });
    
    // 计算方案评分
    plan.score = calculatePlanScore(plan, provinceTotalWorkloads);
    console.log(`第${planIndex + 1}个方案评分: ${plan.score}`);
    
    return plan;
}

// 计算每个评卷点的自身工作量
function calculateSelfWorkloads(gradingPoints, subjectWorkloads) {
    const selfWorkloads = {};
    
    gradingPoints.forEach(gp => {
        let totalWorkload = 0;
        
        // 计算该评卷点所有科目的总工作量
        Object.values(subjectWorkloads).forEach(workload => {
            if (workload && workload.provinceWorkloads) {
                const provinceWorkload = workload.provinceWorkloads[gp.provinceName];
                if (provinceWorkload) {
                    totalWorkload += provinceWorkload.workload;
                }
            }
        });
        
        selfWorkloads[gp.provinceName] = totalWorkload;
    });
    
    return selfWorkloads;
}

// 为评卷点分配科目 - 智能分配算法
function allocateSubjectToGradingPoint(gradingPoint, availableBatches, subjectWorkloads, provinceTotalWorkloads, forcedSubject, planIndex) {
    console.log(`为评卷点${gradingPoint.provinceName}分配科目`);
    
    // 如果指定了强制科目（如福建省的财务管理）
    if (forcedSubject) {
        console.log(`${gradingPoint.provinceName} 强制分配科目: ${forcedSubject}`);
        return allocateSpecificSubject(gradingPoint, forcedSubject, availableBatches, subjectWorkloads, provinceTotalWorkloads);
    }
    
    // 获取评卷点的优势科目和禁评科目
    const advantageousSubjects = parseSubjects(gradingPoint.advantageousSubjects || '');
    const forbiddenSubjects = parseSubjects(gradingPoint.forbiddenSubjects || '');
    
    console.log(`${gradingPoint.provinceName} 优势科目: ${advantageousSubjects.join(', ')}, 禁评科目: ${forbiddenSubjects.join(', ')}`);
    
    // 第一步：优先选择优势科目
    let selectedSubject = null;
    
    // 按科目优先级排序（中级会计实务 > 财务管理 > 经济法）
    const subjectPriority = ['中级会计实务', '财务管理', '经济法'];
    
    // 在优势科目中按优先级选择
    for (const subject of subjectPriority) {
        if (advantageousSubjects.includes(subject) && 
            availableBatches[subject] && 
            availableBatches[subject].length > 0) {
            selectedSubject = subject;
            console.log(`${gradingPoint.provinceName} 选择优势科目: ${subject}`);
            break;
        }
    }
    
    // 第二步：如果没有优势科目可用，选择非禁评科目
    if (!selectedSubject) {
        console.log(`${gradingPoint.provinceName} 没有可用的优势科目，选择非禁评科目`);
        for (const subject of subjectPriority) {
            if (!forbiddenSubjects.includes(subject) && 
                availableBatches[subject] && 
                availableBatches[subject].length > 0) {
                selectedSubject = subject;
                console.log(`${gradingPoint.provinceName} 选择非禁评科目: ${subject}`);
                break;
            }
        }
    }
    
    // 第三步：如果还是没有，选择任何可用科目
    if (!selectedSubject) {
        console.log(`${gradingPoint.provinceName} 没有合适的科目，选择任何可用科目`);
        for (const subject of subjectPriority) {
            if (availableBatches[subject] && availableBatches[subject].length > 0) {
                selectedSubject = subject;
                console.log(`${gradingPoint.provinceName} 选择可用科目: ${subject}`);
                break;
            }
        }
    }
    
    if (selectedSubject) {
        return allocateSpecificSubject(gradingPoint, selectedSubject, availableBatches, subjectWorkloads, provinceTotalWorkloads);
    }
    
    console.log(`${gradingPoint.provinceName} 没有可分配的科目`);
    return null;
}

// 为评卷点分配特定科目
function allocateSpecificSubject(gradingPoint, subject, availableSubjects, subjectWorkloads, selfWorkloads) {
    console.log(`为评卷点${gradingPoint.provinceName}分配科目${subject}`);
    
    const batches = availableSubjects[subject];
    if (!batches || batches.length === 0) {
        console.warn(`科目${subject}没有可用批次`);
        return null;
    }
    
    const selfWorkload = selfWorkloads[gradingPoint.provinceName];
    const targetRatio = getTargetRatio(subject); // 根据科目确定目标比例
    
    console.log(`${gradingPoint.provinceName} 自身工作量: ${selfWorkload}, 目标比例: ${targetRatio}`);
    
    // 计算需要分配的工作量
    const targetWorkload = selfWorkload * targetRatio;
    
    // 选择批次进行分配
    const allocatedBatches = selectBatchesForAllocation(batches, subjectWorkloads, targetWorkload, gradingPoint);
    
    if (allocatedBatches.length === 0) {
        console.warn(`无法为${gradingPoint.provinceName}分配${subject}的批次`);
        return null;
    }
    
    // 计算实际分配的工作量
    const allocatedWorkload = calculateAllocatedWorkload(allocatedBatches, subjectWorkloads, gradingPoint);
    const actualRatio = allocatedWorkload / selfWorkload;
    
    return {
        gradingPoint: gradingPoint,
        allocatedSubject: subject,
        allocatedBatches: allocatedBatches,
        targetWorkload: targetWorkload,
        allocatedWorkload: allocatedWorkload,
        selfWorkload: selfWorkload,
        ratio: actualRatio,
        targetRatio: targetRatio
    };
}

// 根据科目确定目标比例
function getTargetRatio(subject) {
    switch (subject) {
        case '经济法':
            return 0.95; // 95%
        case '财务管理':
            return 1.0; // 100%
        case '中级会计实务':
            return 1.05; // 105%
        default:
            return 1.0;
    }
}

// 选择批次进行分配 - 智能选择算法
function selectBatchesForAllocation(batches, subjectWorkloads, targetWorkload, gradingPoint) {
    console.log(`为${gradingPoint.provinceName}选择批次，目标工作量: ${targetWorkload}`);
    
    const selectedBatches = [];
    let currentWorkload = 0;
    
    // 计算每个批次的该评卷点工作量
    const batchWorkloads = batches.map(batch => {
        const workload = subjectWorkloads[batch];
        if (!workload || !workload.provinceWorkloads) return { batch, workload: 0 };
        
        const provinceWorkload = workload.provinceWorkloads[gradingPoint.provinceName];
        return { 
            batch, 
            workload: provinceWorkload ? provinceWorkload.workload : 0 
        };
    }).filter(item => item.workload > 0);
    
    console.log(`${gradingPoint.provinceName} 可用批次工作量:`, batchWorkloads);
    
    // 按工作量从大到小排序，优先选择工作量大的批次
    batchWorkloads.sort((a, b) => b.workload - a.workload);
    
    // 智能选择批次
    for (const { batch, workload } of batchWorkloads) {
        if (selectedBatches.length >= 2) break; // 最多分配2个批次
        
        // 检查是否超过目标工作量（允许5%-110%的范围）
        const newTotalWorkload = currentWorkload + workload;
        const minTarget = targetWorkload * 0.95;
        const maxTarget = targetWorkload * 1.10;
        
        if (newTotalWorkload <= maxTarget) {
            selectedBatches.push(batch);
            currentWorkload = newTotalWorkload;
            console.log(`选择批次${batch}，工作量: ${workload}，累计: ${currentWorkload}`);
            
            // 如果已经达到目标工作量的95%，可以考虑停止
            if (currentWorkload >= minTarget) {
                console.log(`已达到目标工作量的95%，停止选择`);
                break;
            }
        }
    }
    
    // 如果没有分配到任何批次，至少分配一个批次
    if (selectedBatches.length === 0 && batches.length > 0) {
        selectedBatches.push(batches[0]);
        console.log(`强制分配批次${batches[0]}`);
    }
    
    console.log(`${gradingPoint.provinceName} 最终选择批次: ${selectedBatches.join(', ')}, 总工作量: ${currentWorkload}`);
    return selectedBatches;
}

// 创建智能分配方案 - 根据实际需求实现
function createDefaultAllocationPlan(subjectWorkloads, gradingPoints, subjects) {
    console.log('创建智能分配方案');
    
    const plan = {
        planIndex: 0,
        allocations: {},
        score: 100,
        gradingAreas: {}
    };
    
    // 1. 计算每个评卷点的自身工作量
    const selfWorkloads = calculateSelfWorkloads(gradingPoints, subjectWorkloads);
    console.log('各评卷点自身工作量:', selfWorkloads);
    
    // 2. 按科目分组批次
    const subjectGroups = {
        '中级会计实务': ['中级会计实务1', '中级会计实务2', '中级会计实务3'],
        '财务管理': ['财务管理1', '财务管理2', '财务管理3'],
        '经济法': ['经济法1', '经济法2', '经济法3']
    };
    
    // 3. 为每个评卷点分配科目和批次
    const availableBatches = { ...subjectGroups };
    
    // 特殊处理：福建省只分配财务管理
    const fujianGradingPoint = gradingPoints.find(gp => gp.provinceName === '福建省');
    if (fujianGradingPoint) {
        const fujianAllocation = allocateSubjectToGradingPoint(
            fujianGradingPoint, 
            '财务管理', 
            availableBatches, 
            subjectWorkloads, 
            selfWorkloads[fujianGradingPoint.provinceName],
            [], // processedData - 暂时传空数组
            plan
        );
        if (fujianAllocation) {
            plan.allocations[fujianGradingPoint.provinceName] = fujianAllocation;
            updateGradingAreas(plan, fujianAllocation);
            removeAllocatedBatches(availableBatches, fujianAllocation.allocatedBatches);
        }
    }
    
    // 4. 为其他评卷点分配科目
    gradingPoints.forEach(gradingPoint => {
        if (gradingPoint.provinceName === '福建省') return; // 已处理
        
        const allocation = allocateSubjectToGradingPoint(
            gradingPoint,
            null, // 自动选择科目
            availableBatches,
            subjectWorkloads,
            selfWorkloads[gradingPoint.provinceName],
            [], // processedData - 暂时传空数组
            plan
        );
        
        if (allocation) {
            plan.allocations[gradingPoint.provinceName] = allocation;
            updateGradingAreas(plan, allocation);
            removeAllocatedBatches(availableBatches, allocation.allocatedBatches);
        }
    });
    
    console.log('智能分配方案:', plan);
    return plan;
}

// 计算评卷点自身工作量
function calculateSelfWorkloads(gradingPoints, subjectWorkloads) {
    const selfWorkloads = {};
    
    gradingPoints.forEach(gp => {
        let totalWorkload = 0;
        
        // 计算该评卷点所有科目的总工作量
        Object.values(subjectWorkloads).forEach(batchWorkload => {
            if (batchWorkload && batchWorkload.provinceWorkloads) {
                const provinceWorkload = batchWorkload.provinceWorkloads[gp.provinceName];
                if (provinceWorkload) {
                    totalWorkload += provinceWorkload.workload || 0;
                }
            }
        });
        
        selfWorkloads[gp.provinceName] = totalWorkload;
    });
    
    return selfWorkloads;
}

// 为评卷点分配科目
function allocateSubjectToGradingPoint(gradingPoint, forcedSubject, availableBatches, subjectWorkloads, selfWorkload) {
    console.log(`为${gradingPoint.provinceName}分配科目，自身工作量: ${selfWorkload}`);
    
    // 获取优势科目和禁评科目
    const advantageousSubjects = parseSubjects(gradingPoint.advantageousSubjects || '');
    const forbiddenSubjects = parseSubjects(gradingPoint.forbiddenSubjects || '');
    
    console.log(`${gradingPoint.provinceName} 优势科目: ${advantageousSubjects.join(', ')}, 禁评科目: ${forbiddenSubjects.join(', ')}`);
    
    // 确定要分配的科目
    let targetSubject = forcedSubject;
    if (!targetSubject) {
        // 按优先级选择科目：中级会计实务 > 财务管理 > 经济法
        const subjectPriority = ['中级会计实务', '财务管理', '经济法'];
        for (const subject of subjectPriority) {
            if (advantageousSubjects.includes(subject) && 
                !forbiddenSubjects.includes(subject) && 
                availableBatches[subject] && 
                availableBatches[subject].length > 0) {
                targetSubject = subject;
                break;
            }
        }
    }
    
    if (!targetSubject || !availableBatches[targetSubject]) {
        console.log(`${gradingPoint.provinceName} 没有可分配的科目`);
        return null;
    }
    
    // 分配批次
    const allocatedBatches = selectBatchesForAllocation(
        availableBatches[targetSubject],
        subjectWorkloads,
        selfWorkload,
        gradingPoint.provinceName
    );
    
    if (allocatedBatches.length === 0) {
        console.log(`${gradingPoint.provinceName} 没有分配到批次`);
        return null;
    }
    
    // 计算分配的工作量
    let allocatedWorkload = 0;
    allocatedBatches.forEach(batch => {
        const batchWorkload = subjectWorkloads[batch];
        if (batchWorkload && batchWorkload.provinceWorkloads) {
            const provinceWorkload = batchWorkload.provinceWorkloads[gradingPoint.provinceName];
            if (provinceWorkload) {
                allocatedWorkload += provinceWorkload.workload || 0;
            }
        }
    });
    
    const ratio = selfWorkload > 0 ? (allocatedWorkload / selfWorkload) : 0;
    
    return {
        gradingPoint: gradingPoint,
        allocatedSubject: targetSubject,
        allocatedBatches: allocatedBatches,
        allocatedWorkload: allocatedWorkload,
        selfWorkload: selfWorkload,
        ratio: ratio,
        targetRatio: getTargetRatio(targetSubject)
    };
}

// 选择批次进行分配
function selectBatchesForAllocation(batches, subjectWorkloads, targetWorkload, gradingPointName) {
    console.log(`为${gradingPointName}选择批次，目标工作量: ${targetWorkload}`);
    
    const selectedBatches = [];
    let currentWorkload = 0;
    
    // 计算每个批次的该评卷点工作量
    const batchWorkloads = batches.map(batch => {
        const batchWorkload = subjectWorkloads[batch];
        let workload = 0;
        
        if (batchWorkload && batchWorkload.provinceWorkloads) {
            const provinceWorkload = batchWorkload.provinceWorkloads[gradingPointName];
            if (provinceWorkload) {
                workload = provinceWorkload.workload || 0;
            }
        }
        
        return { batch, workload };
    }).filter(item => item.workload > 0);
    
    // 按工作量从大到小排序
    batchWorkloads.sort((a, b) => b.workload - a.workload);
    
    // 选择批次，目标95%-105%
    for (const { batch, workload } of batchWorkloads) {
        if (selectedBatches.length >= 2) break; // 最多2个批次
        
        const newTotalWorkload = currentWorkload + workload;
        const ratio = newTotalWorkload / targetWorkload;
        
        if (ratio <= 1.05) { // 不超过105%
            selectedBatches.push(batch);
            currentWorkload = newTotalWorkload;
            console.log(`选择批次${batch}，工作量: ${workload}，累计: ${currentWorkload}，比例: ${(ratio * 100).toFixed(1)}%`);
            
            if (ratio >= 0.95) { // 达到95%就停止
                break;
            }
        }
    }
    
    return selectedBatches;
}

// 获取目标比例
function getTargetRatio(subject) {
    switch (subject) {
        case '经济法': return 0.95;
        case '财务管理': return 1.0;
        case '中级会计实务': return 1.05;
        default: return 1.0;
    }
}

// 更新评卷区域
function updateGradingAreas(plan, allocation) {
    allocation.allocatedBatches.forEach(batch => {
        if (!plan.gradingAreas[batch]) {
            plan.gradingAreas[batch] = [];
        }
        plan.gradingAreas[batch].push(allocation.gradingPoint.provinceName);
    });
}

// 移除已分配的批次
function removeAllocatedBatches(availableBatches, allocatedBatches) {
    allocatedBatches.forEach(batch => {
        const subject = batch.replace(/(\d+)$/, '');
        if (availableBatches[subject]) {
            availableBatches[subject] = availableBatches[subject].filter(b => b !== batch);
        }
    });
}

// 解析科目字符串
function parseSubjects(subjectsStr) {
    if (!subjectsStr || subjectsStr.trim() === '') {
        return [];
    }
    
    // 支持多种分隔符：逗号、分号、空格
    return subjectsStr.split(/[,;\s]+/).filter(subject => subject.trim() !== '');
}

// 计算分配的工作量
function calculateAllocatedWorkload(batches, subjectWorkloads, gradingPoint) {
    let totalWorkload = 0;
    
    batches.forEach(batch => {
        const workload = subjectWorkloads[batch];
        if (workload && workload.provinceWorkloads) {
            const provinceWorkload = workload.provinceWorkloads[gradingPoint.provinceName];
            if (provinceWorkload) {
                totalWorkload += provinceWorkload.workload;
            }
        }
    });
    
    return totalWorkload;
}

// 解析科目字符串
function parseSubjects(subjectsStr) {
    if (!subjectsStr) return [];
    
    if (Array.isArray(subjectsStr)) {
        return subjectsStr;
    } else if (typeof subjectsStr === 'string') {
        return subjectsStr.split(',').map(s => s.trim());
    }
    
    return [];
}

// 计算方案得分
function calculatePlanScore(plan, selfWorkloads) {
    let score = 0;
    let validCount = 0;
    
    Object.values(plan.allocations).forEach(allocation => {
        if (!allocation) return;
        
        const ratio = allocation.ratio;
        const targetRatio = allocation.targetRatio;
        
        // 计算与目标比例的偏差
        const deviation = Math.abs(ratio - targetRatio);
        
        if (deviation <= 0.1) { // 偏差在10%以内
            score += 100 - deviation * 1000; // 越接近目标比例得分越高
            validCount++;
        } else {
            score += Math.max(0, 50 - deviation * 500); // 超出范围扣分
        }
    });
    
    return validCount > 0 ? score / validCount : 0;
}

// 选择最优方案
function selectBestPlan(allocationPlans) {
    console.log('选择最优方案，输入方案数量:', allocationPlans.length);
    
    if (allocationPlans.length === 0) {
        console.warn('没有可用的分配方案');
        return null;
    }
    
    // 按得分排序，选择得分最高的方案
    allocationPlans.sort((a, b) => b.score - a.score);
    const bestPlan = allocationPlans[0];
    console.log('选择的最优方案:', bestPlan);
    return bestPlan;
}

// 获取评卷区域 - 修复版本
function getGradingArea(batch, plan) {
    if (!plan || !plan.allocations) return '-';
    
    const allocatedGradingPoints = Object.values(plan.allocations)
        .filter(allocation => allocation && allocation.allocatedBatches && allocation.allocatedBatches.includes(batch))
        .map(allocation => allocation.gradingPoint.provinceName);
    
    return allocatedGradingPoints.join('、') || '-';
}

// 检查省份是否被分配 - 修复版本
function isProvinceAllocated(batch, provinceName, plan) {
    if (!plan || !plan.allocations) return false;
    
    const allocation = plan.allocations[provinceName];
    return allocation && allocation.allocatedBatches && allocation.allocatedBatches.includes(batch);
}

// 显示分配结果表格
function displayAllocationTable(allocationResult) {
    console.log('displayAllocationTable called with allocationResult:', allocationResult);
    const { subjectWorkloads, gradingPoints, subjects, provinceTotalWorkloads, processedData } = allocationResult;
    console.log('displayAllocationTable - Destructured data:', { subjectWorkloads, gradingPoints, subjects, provinceTotalWorkloads, processedData });
    
    // 调试信息
    console.log('displayAllocationTable被调用了！数据长度:', processedData ? processedData.length : 'undefined');
    console.log('第一条数据:', processedData ? processedData[0] : 'undefined');
    console.log('subjectWorkloads:', subjectWorkloads);

    const gradingReportSection = document.getElementById('grading-report-section');
    if (!gradingReportSection) {
        console.error('无法找到 grading-report-section 元素');
        return;
    }

    // 获取所有唯一的省份名称，用于生成列
    // 过滤掉四川代评的6个省份，因为它们的数据已经合并到四川了
    const proxyProvinces = ['内蒙', '新疆', '西藏', '青海', '宁夏', '兵团'];
    const allProvinces = [...new Set(processedData.map(p => p.province))]
        .filter(province => !proxyProvinces.includes(province))
        .sort();
    console.log('所有省份(过滤代评省份后):', allProvinces);

    // 生成颜色映射 (只为评卷点生成颜色)
    const colorMap = generateColorMap(gradingPoints);
    console.log('颜色映射:', colorMap);

    let html = '<div class="table-responsive" style="max-height: 70vh; overflow-y: auto;">';
    html += '<table class="table table-bordered table-hover table-sm text-center" style="font-size: 0.85rem; white-space: nowrap;">';

    // Generate table headers
    let headerHtml = `
        <thead>
            <tr>
                <th rowspan="2">考试科目</th>
                <th rowspan="2">折算系数</th>
                <th rowspan="2">评卷区域</th>
                <th colspan="2">总计</th>
                ${allProvinces.map(province => `<th colspan="2">${province}</th>`).join('')}
            </tr>
            <tr>
                <th>试卷数量合计</th>
                <th>折算工作量合计</th>
                ${allProvinces.map(() => `<th>试卷数量</th><th>折算工作量</th>`).join('')}
            </tr>
        </thead>
    `;
    html += headerHtml;

    // Generate table body
    let bodyHtml = '<tbody>';
    Object.entries(subjectWorkloads).forEach(([batch, workload]) => {
        // 计算当前批次的总试卷数量和总折算工作量
        let batchTotalPapers = 0;
        let batchTotalWorkload = 0;
        
        // 计算所有省份（包括代评省份）的总和
        processedData.forEach(record => {
            if (record.subject === batch) {
                const papers = record.actualTestTakers || 0;
                batchTotalPapers += papers;
                const subjectConfig = subjects.find(s => s.subjectName === batch.replace(/(\d+)$/, ''));
                const conversionFactor = subjectConfig ? subjectConfig.workloadCoefficient : 1;
                batchTotalWorkload += Math.round(papers * conversionFactor);
            }
        });
        
        bodyHtml += `<tr>
            <td>${batch.replace(/(\d+)$/, '')}</td>
            <td>${subjects.find(s => s.subjectName === batch.replace(/(\d+)$/, ''))?.workloadCoefficient || 1}</td>
            <td>${getGradingAreaForBatch(batch, allocationResult.bestPlan)}</td>
            <td>${batchTotalPapers.toLocaleString()}</td>
            <td>${batchTotalWorkload.toLocaleString()}</td>
        `;

        allProvinces.forEach(provinceName => {
            // 直接从原始数据中查找对应省份和科目的记录
            const record = processedData.find(p => p.province === provinceName && p.subject === batch && !p.isProxy);
            let papers = 0;
            let workloadValue = 0;
            let isAllocated = false;

            if (record) {
                papers = record.actualTestTakers || 0;
                const subjectConfig = subjects.find(s => s.subjectName === batch.replace(/(\d+)$/, ''));
                const conversionFactor = subjectConfig ? subjectConfig.workloadCoefficient : 1;
                workloadValue = Math.round(papers * conversionFactor);
                isAllocated = papers > 0;
            }
            
            // 添加调试信息
            if (provinceName === '北京' && batch === '中级会计实务1') {
                console.log(`调试 - 北京 中级会计实务1:`, {
                    record: record,
                    papers: papers,
                    workloadValue: workloadValue
                });
            }

            // For coloring, we need to know if this province is a grading point
            const isGradingPoint = gradingPoints.some(gp => gp.provinceName === provinceName);
            const colorClass = isGradingPoint && isAllocated ? `bg-${colorMap[provinceName]}` : ''; // Only color if it's a grading point AND has data

            bodyHtml += `<td class="${colorClass}">${papers.toLocaleString()}</td><td class="${colorClass}">${workloadValue.toLocaleString()}</td>`;
        });
        bodyHtml += '</tr>';
    });
    bodyHtml += '</tbody>';
    html += bodyHtml;

    // Generate summary rows
    html += generateSimpleSummaryRows(subjectWorkloads, allProvinces, colorMap, provinceTotalWorkloads, allocationResult.bestPlan, processedData, subjects, gradingPoints);

    html += '</table>';
    html += '</div>'; // Close table-responsive

    // 移除评卷点工作量统计部分

    gradingReportSection.innerHTML = html;
    switchSection('grading-report-section');
}

// 简化的评卷区域显示 - 显示有工作量的评卷点
function getSimpleGradingArea(batch, workload, gradingPoints) {
    if (!workload || !workload.provinceWorkloads) return '-';
    
    const gradingAreas = [];
    gradingPoints.forEach(gp => {
        const provinceWorkload = workload.provinceWorkloads[gp.provinceName];
        if (provinceWorkload && provinceWorkload.papers > 0) {
            gradingAreas.push(gp.provinceName);
        }
    });
    
    return gradingAreas.join('、') || '-';
}

// 计算评卷点总工作量
function calculateGradingPointTotalWorkload(gradingPoint, subjectWorkloads) {
    let totalWorkload = 0;
    
    Object.values(subjectWorkloads || {}).forEach(workload => {
        if (workload && workload.provinceWorkloads) {
            const provinceWorkload = workload.provinceWorkloads[gradingPoint.provinceName];
            if (provinceWorkload) {
                totalWorkload += provinceWorkload.workload || 0;
            }
        }
    });
    
    return totalWorkload;
}

// 计算评卷点总试卷数
function calculateGradingPointTotalPapers(gradingPoint, subjectWorkloads) {
    let totalPapers = 0;
    
    Object.values(subjectWorkloads || {}).forEach(workload => {
        if (workload && workload.provinceWorkloads) {
            const provinceWorkload = workload.provinceWorkloads[gradingPoint.provinceName];
            if (provinceWorkload) {
                totalPapers += provinceWorkload.papers || 0;
            }
        }
    });
    
    return totalPapers;
}

// 生成简化的汇总行
function generateSimpleSummaryRows(subjectWorkloads, allProvinces, colorMap, provinceTotalWorkloads, bestPlan, processedData, subjects, gradingPoints) {
    let html = '';

    // 从processedData重新计算总体数据
    let overallTotalPapersBefore = 0;
    let overallTotalWorkloadBefore = 0;
    
    // 计算每个省份的总数据
    const provinceTotals = {};
    allProvinces.forEach(provinceName => {
        provinceTotals[provinceName] = { totalPapers: 0, totalConvertedWorkload: 0 };
    });
    
    // 遍历所有数据，计算总计
    processedData.forEach(record => {
        if (!record.isProxy && allProvinces.includes(record.province)) {
            const papers = record.actualTestTakers || 0;
            const subjectConfig = subjects.find(s => s.subjectName === record.subject.replace(/(\d+)$/, ''));
            const conversionFactor = subjectConfig ? subjectConfig.workloadCoefficient : 1;
            const workload = Math.round(papers * conversionFactor);
            
            overallTotalPapersBefore += papers;
            overallTotalWorkloadBefore += workload;
            
            if (provinceTotals[record.province]) {
                provinceTotals[record.province].totalPapers += papers;
                provinceTotals[record.province].totalConvertedWorkload += workload;
            }
        }
    });

    // 合计(分配前)
    html += '<tr class="table-secondary"><td colspan="3"><strong>合计(分配前)</strong></td>';
    html += `<td><strong>${overallTotalPapersBefore.toLocaleString()}</strong></td><td><strong>${overallTotalWorkloadBefore.toLocaleString()}</strong></td>`;
    allProvinces.forEach(provinceName => {
        const totalData = provinceTotals[provinceName] || { totalPapers: 0, totalConvertedWorkload: 0 };
        html += `<td><strong>${totalData.totalPapers.toLocaleString()}</strong></td><td><strong>${totalData.totalConvertedWorkload.toLocaleString()}</strong></td>`;
    });
    html += '</tr>';

    // 分配后工作量
    html += '<tr class="table-info"><td colspan="3"><strong>分配后工作量</strong></td>';
    
    // 计算分配后的总体工作量
    let overallAllocatedPapers = 0;
    let overallAllocatedWorkload = 0;
    
    if (bestPlan && bestPlan.allocations) {
        Object.values(bestPlan.allocations).forEach(allocation => {
            overallAllocatedWorkload += allocation.allocatedWorkload || 0;
        });
    }
    
    html += `<td><strong>${overallAllocatedPapers.toLocaleString()}</strong></td><td><strong>${overallAllocatedWorkload.toLocaleString()}</strong></td>`;
    
    allProvinces.forEach(provinceName => {
        let allocatedWorkload = 0;
        if (bestPlan && bestPlan.allocations && bestPlan.allocations[provinceName]) {
            allocatedWorkload = bestPlan.allocations[provinceName].allocatedWorkload || 0;
        }
        
        // 为评卷点添加颜色
        const isGradingPoint = gradingPoints.some(gp => gp.provinceName === provinceName);
        const colorClass = isGradingPoint && allocatedWorkload > 0 ? `bg-${colorMap[provinceName]}` : '';
        
        html += `<td><strong>0</strong></td><td class="${colorClass}"><strong>${allocatedWorkload.toLocaleString()}</strong></td>`;
    });
    html += '</tr>';

    // 分配工作量变化(分配后/分配前)
    html += '<tr class="table-warning"><td colspan="3"><strong>分配工作量变化(分配后/分配前)</strong></td>';
    
    const overallRatio = overallTotalWorkloadBefore > 0 ? (overallAllocatedWorkload / overallTotalWorkloadBefore * 100) : 0;
    html += `<td><strong>0.0%</strong></td><td><strong>${overallRatio.toFixed(1)}%</strong></td>`;
    
    allProvinces.forEach(provinceName => {
        const totalData = provinceTotals[provinceName] || { totalPapers: 0, totalConvertedWorkload: 0 };
        let allocatedWorkload = 0;
        if (bestPlan && bestPlan.allocations && bestPlan.allocations[provinceName]) {
            allocatedWorkload = bestPlan.allocations[provinceName].allocatedWorkload || 0;
        }
        
        const ratio = totalData.totalConvertedWorkload > 0 ? (allocatedWorkload / totalData.totalConvertedWorkload * 100) : 0;
        const colorClass = ratio > 0 ? 'bg-success' : 'bg-danger';
        html += `<td><strong>0.0%</strong></td><td class="${colorClass}"><strong>${ratio.toFixed(1)}%</strong></td>`;
    });
    html += '</tr>';

    return html;
}

// 生成颜色映射
function generateColorMap(gradingPoints) {
    const colors = ['primary', 'success', 'warning', 'danger', 'info', 'secondary', 'dark', 'light'];
    const colorMap = {};
    
    gradingPoints.forEach((gp, index) => {
        colorMap[gp.provinceName] = colors[index % colors.length];
    });
    
    return colorMap;
}

// 下载分配表
function downloadAllocationTable() {
    alert('下载功能开发中...');
}

// 生成备选方案
function generateAlternativePlan() {
    alert('备选方案功能开发中...');
}

// 创建方案
function createPlan() {
    console.log('创建方案');
    alert('创建方案功能开发中...');
}

// 下一步功能
function nextStep() {
    // 切换到加载数据页面
    switchSection('load-data');
}

// 导出到全局作用域
window.switchSection = switchSection;
window.addGradingPoint = addGradingPoint;
window.editGradingPoint = editGradingPoint;
window.deleteGradingPoint = deleteGradingPoint;
window.populateGradingPoints = populateGradingPoints;
window.addSubject = addSubject;
window.editSubject = editSubject;
window.deleteSubject = deleteSubject;
window.createPlan = createPlan;
window.nextStep = nextStep;
window.showLoadDataDialog = showLoadDataDialog;
window.selectDataFile = selectDataFile;
window.handleFileSelect = handleFileSelect;
window.confirmImport = confirmImport;
window.generateAllocation = generateAllocation;
window.downloadAllocationTable = downloadAllocationTable;
window.generateAlternativePlan = generateAlternativePlan;

// 简化版本的分配算法函数
function allocateSpecificSubject(gradingPoint, subject, availableBatches, subjectWorkloads, provinceTotalWorkloads) {
    console.log(`为${gradingPoint.provinceName}分配${subject}科目`);
    
    if (!availableBatches[subject] || availableBatches[subject].length === 0) {
        console.log(`没有可用的${subject}批次`);
        return null;
    }
    
    // 简化版本：分配第一个批次
    const allocatedBatch = availableBatches[subject][0];
    const workload = subjectWorkloads[allocatedBatch];
    
    if (!workload) {
        console.log(`没有找到${allocatedBatch}的工作量数据`);
        return null;
    }
    
    return {
        gradingPoint: gradingPoint.provinceName,
        subject: subject,
        allocatedBatches: [allocatedBatch],
        allocatedWorkload: workload.totalWorkload,
        targetWorkload: provinceTotalWorkloads[gradingPoint.provinceName]?.totalConvertedWorkload || 0
    };
}

function calculatePlanScore(plan, provinceTotalWorkloads) {
    console.log('计算方案评分:', plan);
    
    let totalScore = 0;
    let validAllocations = 0;
    
    Object.entries(plan.allocations).forEach(([provinceName, allocation]) => {
        const targetWorkload = provinceTotalWorkloads[provinceName]?.totalConvertedWorkload || 0;
        const allocatedWorkload = allocation.allocatedWorkload || 0;
        
        if (targetWorkload > 0) {
            const ratio = allocatedWorkload / targetWorkload;
            const score = Math.max(0, 100 - Math.abs(ratio - 1) * 100); // 越接近1分越高
            totalScore += score;
            validAllocations++;
        }
    });
    
    return validAllocations > 0 ? totalScore / validAllocations : 0;
}

function selectBestPlan(allocationPlans) {
    if (!allocationPlans || allocationPlans.length === 0) {
        console.log('没有可用的分配方案');
        return null;
    }
    
    // 选择评分最高的方案
    const bestPlan = allocationPlans.reduce((best, current) => {
        return current.score > best.score ? current : best;
    });
    
    console.log('最佳方案:', bestPlan);
    return bestPlan;
}

// 删除重复的函数定义，只保留最新的简化版本

// 智能分配函数
function allocateIntelligently(gradingPoint, forcedSubject, availableBatches, subjectWorkloads, targetWorkloads, processedData) {
    console.log(`智能分配: ${gradingPoint.provinceName}`);
    
    const targetWorkload = targetWorkloads[gradingPoint.provinceName];
    if (targetWorkload <= 0) {
        console.log(`${gradingPoint.provinceName} 目标工作量为0，跳过`);
        return null;
    }
    
    // 确定要分配的科目
    let subjectToAllocate = forcedSubject;
    if (!subjectToAllocate) {
        subjectToAllocate = selectBestSubject(gradingPoint, availableBatches);
    }
    
    if (!subjectToAllocate || !availableBatches[subjectToAllocate] || availableBatches[subjectToAllocate].length === 0) {
        console.log(`${gradingPoint.provinceName} 没有可分配的科目`);
        return null;
    }
    
    // 智能选择批次组合，使分配比例接近目标
    const targetRatio = getTargetRatio(subjectToAllocate);
    const targetAllocatedWorkload = targetWorkload * targetRatio;
    
    console.log(`${gradingPoint.provinceName} 目标分配工作量: ${targetAllocatedWorkload}, 目标比例: ${targetRatio}`);
    
    const batches = availableBatches[subjectToAllocate];
    const bestBatchCombination = findBestBatchCombination(batches, subjectWorkloads, targetAllocatedWorkload);
    
    if (bestBatchCombination.length === 0) {
        console.log(`${gradingPoint.provinceName} 没有找到合适的批次组合`);
        return null;
    }
    
    // 计算实际分配的工作量
    let totalAllocatedWorkload = 0;
    bestBatchCombination.forEach(batch => {
        const workload = subjectWorkloads[batch];
        if (workload) {
            totalAllocatedWorkload += workload.totalWorkload;
        }
    });
    
    console.log(`${gradingPoint.provinceName} 分配批次: ${bestBatchCombination.join(', ')}, 实际工作量: ${totalAllocatedWorkload}`);
    
    return {
        gradingPoint: gradingPoint.provinceName,
        subject: subjectToAllocate,
        allocatedBatches: bestBatchCombination,
        allocatedWorkload: totalAllocatedWorkload,
        targetWorkload: targetWorkload,
        targetRatio: targetRatio,
        actualRatio: totalAllocatedWorkload / targetWorkload
    };
}

// 选择最佳科目
function selectBestSubject(gradingPoint, availableBatches) {
    const advantageousSubjects = parseSubjects(gradingPoint.advantageousSubjects || '');
    const forbiddenSubjects = parseSubjects(gradingPoint.forbiddenSubjects || '');
    
    console.log(`${gradingPoint.provinceName} 优势科目: ${advantageousSubjects.join(', ')}, 禁评科目: ${forbiddenSubjects.join(', ')}`);
    
    // 优先选择优势科目
    for (const subject of advantageousSubjects) {
        if (availableBatches[subject] && availableBatches[subject].length > 0 && !forbiddenSubjects.includes(subject)) {
            return subject;
        }
    }
    
    // 如果没有优势科目，选择第一个可用的非禁评科目
    const subjectPriority = ['中级会计实务', '财务管理', '经济法'];
    for (const subject of subjectPriority) {
        if (availableBatches[subject] && availableBatches[subject].length > 0 && !forbiddenSubjects.includes(subject)) {
            return subject;
        }
    }
    
    return null;
}

// 找到最佳批次组合
function findBestBatchCombination(batches, subjectWorkloads, targetWorkload) {
    console.log(`寻找最佳批次组合，目标工作量: ${targetWorkload}`);
    
    // 计算每个批次的工作量
    const batchWorkloads = batches.map(batch => ({
        batch: batch,
        workload: subjectWorkloads[batch]?.totalWorkload || 0
    })).filter(item => item.workload > 0);
    
    console.log('可用批次:', batchWorkloads);
    
    // 尝试不同的批次组合
    let bestCombination = [];
    let bestScore = -1;
    
    // 尝试单个批次
    for (const item of batchWorkloads) {
        const score = calculateCombinationScore([item.batch], [item.workload], targetWorkload);
        if (score > bestScore) {
            bestScore = score;
            bestCombination = [item.batch];
        }
    }
    
    // 尝试两个批次的组合
    for (let i = 0; i < batchWorkloads.length; i++) {
        for (let j = i + 1; j < batchWorkloads.length; j++) {
            const combination = [batchWorkloads[i].batch, batchWorkloads[j].batch];
            const workloads = [batchWorkloads[i].workload, batchWorkloads[j].workload];
            const score = calculateCombinationScore(combination, workloads, targetWorkload);
            if (score > bestScore) {
                bestScore = score;
                bestCombination = combination;
            }
        }
    }
    
    console.log(`最佳组合: ${bestCombination.join(', ')}, 评分: ${bestScore}`);
    return bestCombination;
}

// 计算批次组合的评分
function calculateCombinationScore(batches, workloads, targetWorkload) {
    const totalWorkload = workloads.reduce((sum, w) => sum + w, 0);
    const ratio = totalWorkload / targetWorkload;
    
    // 评分标准：越接近1分越高，在95%-105%范围内得分最高
    if (ratio >= 0.95 && ratio <= 1.05) {
        return 100 - Math.abs(ratio - 1) * 100; // 在目标范围内，越接近1分越高
    } else if (ratio > 0.8 && ratio < 1.2) {
        return 50 - Math.abs(ratio - 1) * 50; // 在可接受范围内，但分数较低
    } else {
        return 0; // 超出可接受范围
    }
}

// 获取目标比例
function getTargetRatio(subject) {
    switch (subject) {
        case '经济法':
            return 0.95; // 95%
        case '财务管理':
            return 1.0; // 100%
        case '中级会计实务':
            return 1.05; // 105%
        default:
            return 1.0;
    }
}

// 更新评卷区域
function updateGradingAreas(plan, allocation) {
    allocation.allocatedBatches.forEach(batch => {
        if (!plan.gradingAreas[batch]) {
            plan.gradingAreas[batch] = [];
        }
        plan.gradingAreas[batch].push(allocation.gradingPoint);
    });
}

// 移除已分配的批次
function removeAllocatedBatches(availableBatches, allocation) {
    const subject = allocation.subject;
    if (availableBatches[subject]) {
        availableBatches[subject] = availableBatches[subject].filter(batch => 
            !allocation.allocatedBatches.includes(batch)
        );
    }
}

// 计算智能方案评分
function calculateIntelligentPlanScore(plan, targetWorkloads) {
    console.log('计算智能方案评分:', plan);
    
    let totalScore = 0;
    let validAllocations = 0;
    
    Object.entries(plan.allocations).forEach(([provinceName, allocation]) => {
        const targetWorkload = targetWorkloads[provinceName] || 0;
        const allocatedWorkload = allocation.allocatedWorkload || 0;
        
        if (targetWorkload > 0) {
            const ratio = allocatedWorkload / targetWorkload;
            const targetRatio = allocation.targetRatio || 1.0;
            const adjustedRatio = ratio / targetRatio; // 调整后的比例
            
            let score = 0;
            if (adjustedRatio >= 0.95 && adjustedRatio <= 1.05) {
                score = 100 - Math.abs(adjustedRatio - 1) * 100; // 在目标范围内
            } else if (adjustedRatio > 0.8 && adjustedRatio < 1.2) {
                score = 50 - Math.abs(adjustedRatio - 1) * 50; // 在可接受范围内
            }
            
            totalScore += score;
            validAllocations++;
            
            console.log(`${provinceName}: 比例=${ratio.toFixed(3)}, 调整比例=${adjustedRatio.toFixed(3)}, 评分=${score.toFixed(1)}`);
        }
    });
    
    const finalScore = validAllocations > 0 ? totalScore / validAllocations : 0;
    console.log(`最终评分: ${finalScore.toFixed(1)}`);
    return finalScore;
}

// 获取批次对应的评卷区域
function getGradingAreaForBatch(batch, bestPlan) {
    if (!bestPlan || !bestPlan.gradingAreas || !bestPlan.gradingAreas[batch]) {
        console.log(`批次${batch}: 未分配`);
        return '未分配';
    }
    
    const gradingAreas = bestPlan.gradingAreas[batch];
    console.log(`批次${batch}的评卷点:`, gradingAreas);
    return gradingAreas.join('、');
}

// 简化的智能分配算法 - 确保基本功能运行
function generateIntelligentAllocationPlan(subjectGroups, subjectWorkloads, gradingPoints, subjects, processedData, provinceTotalWorkloads, planIndex) {
    console.log(`=== 生成第${planIndex + 1}个简化分配方案 ===`);
    
    const plan = {
        planIndex: planIndex,
        allocations: {},
        score: 0,
        gradingAreas: {}
    };
    
    // 简化版本：为每个评卷点分配一个科目批次
    const availableBatches = { ...subjectGroups };
    let allocationCount = 0;
    
    gradingPoints.forEach(gp => {
        if (allocationCount >= 10) return; // 最多分配10个评卷点
        
        // 简化：选择第一个可用的科目
        for (const [subject, batches] of Object.entries(availableBatches)) {
            if (batches && batches.length > 0) {
                const batch = batches[0];
                const workload = subjectWorkloads[batch];
                
                if (workload) {
                    const allocation = {
                        gradingPoint: gp.provinceName,
                        subject: subject,
                        allocatedBatches: [batch],
                        allocatedWorkload: workload.totalWorkload,
                        targetWorkload: provinceTotalWorkloads[gp.provinceName]?.totalConvertedWorkload || 0
                    };
                    
                    plan.allocations[gp.provinceName] = allocation;
                    
                    // 更新评卷区域
                    if (!plan.gradingAreas[batch]) {
                        plan.gradingAreas[batch] = [];
                    }
                    plan.gradingAreas[batch].push(gp.provinceName);
                    
                    // 移除已分配的批次
                    availableBatches[subject] = batches.filter(b => b !== batch);
                    
                    allocationCount++;
                    console.log(`分配: ${gp.provinceName} -> ${subject} (${batch}), 工作量: ${workload.totalWorkload}`);
                    break;
                }
            }
        }
    });
    
    // 计算方案评分
    plan.score = calculateIntelligentPlanScore(plan, provinceTotalWorkloads);
    console.log(`方案${planIndex + 1}完成，分配了${allocationCount}个评卷点，评分: ${plan.score}`);
    
    return plan;
}