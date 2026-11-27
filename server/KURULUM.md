# Zıpzıp Macera sunucusu — kurulum (AlmaLinux 9, nginx + PHP-FPM)

Alan adı yer tutucu: `piksel.ziatstudio.com` (DNS henüz yok). API taban adresi: `https://piksel.ziatstudio.com/api`.
Gereksinim: PHP 8.1+ (Remi), uzantılar `pdo_sqlite`, `mbstring`. Composer yok.

## 0. Yayın modeli
Sunucuda git yok. Yayın PC'den yapılır (yayinla.sh ile `server/` içeriğini kopyala; `veri/` ve `test.mjs` KOPYALANMAZ).
Elle yüklemeden sonra: `kod-koruma kilitle` ve `kod-koruma imzala` çalıştırılır. Kod `root:pikselapi` sahipliğinde, dizin 750 / dosya 640 (salt okunur); yalnızca `veri/` FPM kullanıcısına yazılabilir.

## 1. Kullanıcı ve dizinler
```
useradd -r -s /sbin/nologin pikselapi
mkdir -p /var/www/piksel/{kod,veri}
# kod/ = server/ içeriği (public/, src/, arac.php); web kökü yalnızca kod/public
chown -R root:pikselapi /var/www/piksel/kod
find /var/www/piksel/kod -type d -exec chmod 750 {} \;
find /var/www/piksel/kod -type f -exec chmod 640 {} \;
chown pikselapi:pikselapi /var/www/piksel/veri && chmod 700 /var/www/piksel/veri
chcon -R -t httpd_sys_content_t /var/www/piksel/kod
semanage fcontext -a -t httpd_sys_rw_content_t '/var/www/piksel/veri(/.*)?' && restorecon -Rv /var/www/piksel/veri
```
nginx kullanıcısı `public/` içini okuyabilmeli: `usermod -aG pikselapi nginx` (ya da havuz soketini/nginx grubunu mevcut düzene uydurun).

## 2. PHP-FPM havuzu: `/etc/php-fpm.d/piksel.conf` (Remi'de yol `/etc/opt/remi/php83/php-fpm.d/`)
```
[piksel]
user = pikselapi
group = pikselapi
listen = /run/php-fpm/piksel.sock
listen.owner = pikselapi
listen.group = nginx
listen.mode = 0660
pm = ondemand
pm.max_children = 8
pm.process_idle_timeout = 30s
php_admin_value[open_basedir] = /var/www/piksel:/tmp
php_admin_value[upload_max_filesize] = 1M
php_admin_value[post_max_size] = 128K
php_admin_value[expose_php] = Off
php_admin_value[display_errors] = Off
php_admin_value[error_log] = /var/log/php-fpm/piksel-error.log
env[PIKSEL_VERI] = /var/www/piksel/veri
```
`systemctl reload php-fpm`. Veritabanı ilk istekte kendini kurar/göç eder (`PRAGMA user_version`).

## 3. nginx: `/etc/nginx/conf.d/piksel.conf`
```
server {
    listen 80;
    server_name piksel.ziatstudio.com;
    root /var/www/piksel/kod/public;

    client_max_body_size 128k;      # hayalet ~87 KB base64

    location /api/ {
        fastcgi_pass unix:/run/php-fpm/piksel.sock;
        include fastcgi_params;
        fastcgi_param SCRIPT_FILENAME $document_root/index.php;
        fastcgi_param HTTP_AUTHORIZATION $http_authorization;
        fastcgi_read_timeout 15s;
    }
    location / { return 404; }
}
```
IP sınırı `REMOTE_ADDR` kullanır: önünde başka proxy/CDN varsa `real_ip` ayarı gerekir.
HTTPS: `certbot --nginx -d piksel.ziatstudio.com` (DNS A kaydı VPS IP'sine çevrildikten sonra). Sonra `nginx -t && systemctl reload nginx`.

## 4. Doğrulama
`curl https://piksel.ziatstudio.com/api/saglik` → `{"tamam":true}`. `veri/piksel.sqlite` oluşmalı (sahibi pikselapi).

## 5. Yönetim (yalnızca SSH, web'den erişilemez)
```
sudo -u pikselapi env PIKSEL_VERI=/var/www/piksel/veri php /var/www/piksel/kod/arac.php ilk 20
... arac.php ad-degistir <id> <ad>
... arac.php sil <id>
```

## 6. Gece yedeği: `/etc/cron.d/piksel-yedek`
```
15 3 * * * pikselapi mkdir -p /var/backups/piksel && sqlite3 /var/www/piksel/veri/piksel.sqlite ".backup '/var/backups/piksel/piksel-$(date +\%F).sqlite'" && find /var/backups/piksel -name '*.sqlite' -mtime +14 -delete
```
(`dnf install sqlite`; `/var/backups/piksel` pikselapi'ye yazılabilir olmalı. Yedeği ayrıca sunucu dışına çekin.)

## 7. Güncelleme
Yayın PC'den kodu kopyala → izinleri yukarıdaki gibi uygula → `kod-koruma kilitle/imzala` → `systemctl reload php-fpm`. Şema değişiklikleri `src/db.php` içindeki göç listesine eklenir, otomatik uygulanır.
