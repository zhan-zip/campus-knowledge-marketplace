UPDATE users SET campus = '知遇大学' WHERE campus = '知序大学';
UPDATE products SET campus = '知遇大学' WHERE campus = '知序大学';
UPDATE orders SET campus = '知遇大学', updated_at = updated_at WHERE campus = '知序大学';
UPDATE messages
SET content = CONCAT('已发起订单 · 知遇大学 校内自提 · ', SUBSTRING(content, CHAR_LENGTH('已发起订单 · 知序大学 校内自提 · ') + 1))
WHERE kind = 'system' AND content LIKE '已发起订单 · 知序大学 校内自提 · %';
UPDATE users SET email = REPLACE(email, '@seed.zhixu.local', '@seed.zhiyu.local')
WHERE email IN ('sya@seed.zhixu.local', 'lws@seed.zhixu.local', 'zyn@seed.zhixu.local',
                'czx@seed.zhixu.local', 'xwx@seed.zhixu.local', 'gmc@seed.zhixu.local');
ALTER TABLE products ALTER COLUMN campus SET DEFAULT '知遇大学';
ALTER TABLE users ALTER COLUMN campus SET DEFAULT '知遇大学';
