-- ============================================================================
-- Excluir a própria conta (LGPD art. 18, VI; exigência da Play Store)
-- ============================================================================
-- Apaga o usuário de auth.users. Tudo o que é dele sai junto pelos
-- ON DELETE CASCADE: profile, listas, reviews, teorias, comentários,
-- curtidas, seguidores, notificações e critérios. Os contadores das
-- reviews/teorias de outras pessoas se ajustam pelos triggers.
--
-- Os arquivos do bucket `avatars` não saem por aqui (o Supabase não deixa
-- apagar storage.objects por SQL): o app apaga a pasta do usuário pela API
-- do Storage antes de chamar esta função.

CREATE OR REPLACE FUNCTION public.delete_my_account()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  uid uuid := auth.uid();
BEGIN
  IF uid IS NULL THEN
    RAISE EXCEPTION 'Entre na conta para excluí-la.' USING ERRCODE = '28000';
  END IF;

  DELETE FROM auth.users WHERE id = uid;
END;
$$;

REVOKE ALL ON FUNCTION public.delete_my_account() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_my_account() TO authenticated;

COMMENT ON FUNCTION public.delete_my_account() IS
  'Exclui a conta de quem chama (auth.uid()) e, em cascata, todos os dados dela.';
