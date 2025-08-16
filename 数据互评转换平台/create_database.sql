-- 创建数据互评转换平台数据库
CREATE DATABASE IF NOT EXISTS `data_mutual_evaluation` 
CHARACTER SET utf8mb4 
COLLATE utf8mb4_unicode_ci;

-- 使用数据库
USE `data_mutual_evaluation`;

-- 创建上传文件记录表
CREATE TABLE IF NOT EXISTS `uploaded_files` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `filename` varchar(255) NOT NULL COMMENT '文件名',
  `original_name` varchar(255) NOT NULL COMMENT '原始文件名',
  `file_path` varchar(500) NOT NULL COMMENT '文件路径',
  `file_size` bigint(20) NOT NULL COMMENT '文件大小(字节)',
  `file_type` enum('registration','config') NOT NULL COMMENT '文件类型',
  `record_count` int(11) DEFAULT 0 COMMENT '记录数量',
  `status` enum('uploaded','processed','error') DEFAULT 'uploaded' COMMENT '处理状态',
  `error_message` text COMMENT '错误信息',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_file_type` (`file_type`),
  KEY `idx_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='上传文件记录表';

-- 创建分配结果表
CREATE TABLE IF NOT EXISTS `allocation_results` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `result_name` varchar(255) NOT NULL COMMENT '分配结果名称',
  `registration_file_id` int(11) NOT NULL COMMENT '报名数据文件ID',
  `config_file_id` int(11) NOT NULL COMMENT '评卷配置文件ID',
  `total_workload` decimal(10,2) NOT NULL COMMENT '总工作量',
  `allocated_workload` decimal(10,2) NOT NULL COMMENT '已分配工作量',
  `province_count` int(11) NOT NULL COMMENT '参与省份数量',
  `subject_count` int(11) NOT NULL COMMENT '科目数量',
  `result_data` json NOT NULL COMMENT '分配结果数据',
  `status` enum('processing','completed','error') DEFAULT 'processing' COMMENT '处理状态',
  `error_message` text COMMENT '错误信息',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_registration_file_id` (`registration_file_id`),
  KEY `idx_config_file_id` (`config_file_id`),
  KEY `idx_status` (`status`),
  CONSTRAINT `fk_allocation_registration_file` FOREIGN KEY (`registration_file_id`) REFERENCES `uploaded_files` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_allocation_config_file` FOREIGN KEY (`config_file_id`) REFERENCES `uploaded_files` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='分配结果表';

-- 插入测试数据（可选）
INSERT INTO `uploaded_files` (`filename`, `original_name`, `file_path`, `file_size`, `file_type`, `record_count`, `status`) VALUES
('test_registration.xlsx', '报名数据-实考（估算）.xlsx', '/uploads/test_registration.xlsx', 20480, 'registration', 0, 'uploaded'),
('test_config.xls', '2025年度中级会计资格考试集中互评试点工作调研汇总表.xls', '/uploads/test_config.xls', 32256, 'config', 0, 'uploaded'); 