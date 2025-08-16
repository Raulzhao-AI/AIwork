const express = require('express');
const multer = require('multer');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3001;

// 创建必要的目录
const dirs = ['uploads', 'output', 'public'];
dirs.forEach(dir => {
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
});

// 中间件
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// 文件上传配置
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, 'uploads/');
    },
    filename: function (req, file, cb) {
        cb(null, Date.now() + '-' + file.originalname);
    }
});

const upload = multer({ storage: storage });

// 文件上传路由
app.post('/upload', upload.single('file'), (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: '没有文件上传' });
    }
    res.json({ 
        message: '文件上传成功', 
        filename: req.file.filename 
    });
});

// Mock API 路由 - 评卷点数据
app.get('/api/grading-points', (req, res) => {
    const mockData = [
        {
            id: 1,
            provinceName: '北京市',
            advantageousSubjects: '经济法(1),中级会计实务(2)',
            forbiddenSubjects: '财务管理',
            isGradingPoint: true,
            institution: '北京评卷中心'
        },
        {
            id: 2,
            provinceName: '浙江省',
            advantageousSubjects: '财务管理(1),中级会计实务(2)',
            forbiddenSubjects: '',
            isGradingPoint: true,
            institution: '浙江评卷中心'
        },
        {
            id: 3,
            provinceName: '福建省',
            advantageousSubjects: '财务管理(1)',
            forbiddenSubjects: '经济法,中级会计实务',
            isGradingPoint: true,
            institution: '福建评卷中心'
        },
        {
            id: 4,
            provinceName: '江西省',
            advantageousSubjects: '中级会计实务(1),经济法(2)',
            forbiddenSubjects: '',
            isGradingPoint: true,
            institution: '江西评卷中心'
        },
        {
            id: 5,
            provinceName: '湖北省',
            advantageousSubjects: '中级会计实务(1),财务管理(2)',
            forbiddenSubjects: '',
            isGradingPoint: true,
            institution: '湖北评卷中心'
        }
    ];
    res.json({ success: true, data: mockData });
});

// Mock API 路由 - 科目数据
app.get('/api/subjects', (req, res) => {
    const mockData = [
        {
            id: 1,
            subjectName: '中级会计实务',
            workloadCoefficient: 1.2
        },
        {
            id: 2,
            subjectName: '财务管理',
            workloadCoefficient: 0.6
        },
        {
            id: 3,
            subjectName: '经济法',
            workloadCoefficient: 1.1
        }
    ];
    res.json({ success: true, data: mockData });
});

// Mock API 路由 - 报名数据
app.get('/api/registration-data', (req, res) => {
    const mockData = [
        {
            id: 1,
            province: '北京市',
            subject: '中级会计实务1',
            actualTestTakers: 1500
        },
        {
            id: 2,
            province: '北京市',
            subject: '中级会计实务2',
            actualTestTakers: 1200
        },
        {
            id: 3,
            province: '北京市',
            subject: '经济法1',
            actualTestTakers: 1800
        },
        {
            id: 4,
            province: '浙江省',
            subject: '财务管理1',
            actualTestTakers: 2000
        },
        {
            id: 5,
            province: '浙江省',
            subject: '中级会计实务1',
            actualTestTakers: 1600
        }
    ];
    res.json({ success: true, data: mockData });
});

// Mock API 路由 - 数据填充
app.post('/api/data-population/populate-grading-points', (req, res) => {
    res.json({ 
        success: true, 
        message: '评卷点数据填充成功' 
    });
});

// 健康检查端点
app.get('/api/health', (req, res) => {
    res.json({
        status: 'OK',
        timestamp: new Date().toISOString(),
        uptime: process.uptime()
    });
});

// 前端路由处理（SPA支持）
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// 错误处理中间件
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ error: '服务器内部错误' });
});

// 启动服务器
app.listen(PORT, () => {
    console.log('🚀 数据互评转换平台服务器已启动');
    console.log('📍 访问地址: http://localhost:' + PORT);
    console.log('📊 API文档: http://localhost:' + PORT + '/api/health');
    console.log('⏰ 启动时间:', new Date().toLocaleString());
});

module.exports = app; 