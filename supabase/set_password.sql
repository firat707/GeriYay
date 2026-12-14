-- =============================================================================
-- Araştırmacı paneli şifresini belirler / değiştirir.
-- 1) Bu dosyayı DEĞİŞTİRMEYİN. İçeriği Supabase > SQL Editor'e yapıştırın.
-- 2) Editörde YALNIZCA aşağıdaki "v_password" satırındaki
--    'BURAYA_YENI_SIFRENIZI_YAZIN' metnini kendi şifrenizle değiştirip çalıştırın.
-- 3) Şifre bcrypt özeti olarak saklanır. Çalıştırdıktan sonra editördeki şifreyi silin.
-- Gerçek şifreyi bu dosyaya yazıp GitHub'a göndermeyin: depo herkese açıktır.
-- =============================================================================
do $$
declare
    v_password text := 'BURAYA_YENI_SIFRENIZI_YAZIN';
begin
    -- Yer tutucu iki parçadan kurulur; "tümünü değiştir" yapılsa bile denetim bozulmaz.
    if v_password = 'BURAYA_YENI_' || 'SIFRENIZI_YAZIN' or length(v_password) < 8 then
        raise exception 'Lütfen önce şifreyi değiştirin (en az 8 karakter).';
    end if;
    insert into geriyay_private.researcher_secret (id, password_hash, updated_at)
    values (1, extensions.crypt(v_password, extensions.gen_salt('bf')), now())
    on conflict (id) do update
        set password_hash = excluded.password_hash, updated_at = now();
end;
$$;
