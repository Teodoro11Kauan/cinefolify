/**
 * Política de privacidade e termos de uso (mesmo texto no mobile e no desktop).
 * Escritos no markdown do app (ver markdown.ts). Ao mudar o conteúdo, atualize
 * LEGAL_UPDATED_AT.
 *
 * Antes de publicar: confirmar LEGAL_CONTACT_EMAIL (precisa ser um email que
 * alguém lê, é o canal da LGPD).
 */

export const LEGAL_UPDATED_AT = '16 de dezembro de 2026';
export const LEGAL_CONTACT_EMAIL = process.env.EXPO_PUBLIC_CONTACT_EMAIL || 'contato@cinefolify.app';

export type LegalDoc = 'privacidade' | 'termos';

export const LEGAL_TITLES: Record<LegalDoc, string> = {
  privacidade: 'Política de privacidade',
  termos: 'Termos de uso',
};

const privacy = (email: string) => `Esta política explica quais dados o Cinefolify guarda, para quê e como você controla tudo isso. Ela segue a Lei Geral de Proteção de Dados (Lei 13.709/2018, a LGPD).

## Quem cuida dos seus dados

O Cinefolify é um projeto independente, mantido pelo desenvolvedor do app, que é o controlador dos dados. Para qualquer assunto sobre privacidade, escreva para ${email}.

## O que guardamos

- **Conta:** email e senha. A senha fica cifrada, nem nós conseguimos lê-la.
- **Perfil:** nome de usuário, nome, bio, foto e gêneros favoritos, se você preencher.
- **O que você cria:** listas, status, notas, notas privadas, progresso de episódios, reviews, teorias, comentários, curtidas e quem você segue.
- **Dados técnicos:** registros de acesso que o servidor guarda por segurança, como endereço IP e data.

Não pedimos documento, telefone, localização, contatos nem acesso a nada do aparelho além da foto que você escolher para o perfil.

## Para que usamos

- Fazer o app funcionar: entrar na conta, salvar suas listas e mostrar o que você publica.
- Mostrar seu conteúdo para outras pessoas, de acordo com a visibilidade que você escolheu.
- Manter o serviço seguro e evitar abuso.

A base legal é a execução do serviço que você pediu ao criar a conta (LGPD, art. 7º, V) e o nosso legítimo interesse em manter o serviço seguro (art. 7º, IX).

**Não vendemos dados, não mostramos anúncios e não usamos rastreadores de publicidade.**

## O que é público

- Seu perfil (nome de usuário, nome, bio, foto e contagens) pode ser visto por quem usa o app.
- Reviews e teorias aparecem conforme a visibilidade escolhida em cada uma: **todo mundo**, **seguidores** ou **só eu**.
- Comentários seguem a visibilidade do conteúdo comentado.
- Suas notas privadas e sua lista nunca aparecem para outras pessoas. As estatísticas só aparecem se você deixar ligado em Ajustes.

## Com quem compartilhamos

- **Supabase:** hospeda o banco de dados, o login e as fotos de perfil. Atua como operador, só segue nossas instruções.
- **TMDB (The Movie Database):** fornece informações e imagens dos filmes e séries. As imagens são carregadas direto dos servidores do TMDB, que recebem o seu endereço IP, como em qualquer site.

Os servidores desses serviços podem ficar fora do Brasil. A transferência acontece com as garantias que a LGPD exige (art. 33).

## Por quanto tempo

Guardamos seus dados enquanto a conta existir. Ao excluir a conta, tudo é apagado na hora. Cópias de segurança do banco podem manter dados por até 30 dias antes de serem descartadas.

## Seus direitos

Pela LGPD (art. 18), você pode confirmar quais dados temos, corrigir, exportar, apagar e revogar o consentimento. No app:

- **Corrigir:** edite o perfil a qualquer momento.
- **Exportar:** Ajustes → Exportar lista gera um arquivo com toda a sua lista.
- **Apagar:** Ajustes → Excluir conta apaga a conta e tudo o que é seu, sem volta.

Para o resto, ou se algo não funcionar, escreva para ${email}. Você também pode reclamar na Autoridade Nacional de Proteção de Dados (ANPD).

## Crianças

O Cinefolify é para quem tem 13 anos ou mais. Se você tem menos de 18, use com o conhecimento dos seus responsáveis.

## Mudanças

Se esta política mudar de um jeito que afete você, avisaremos no app antes de a mudança valer.

Atualizada em ${LEGAL_UPDATED_AT}.`;

const terms = (email: string) => `Ao criar uma conta no Cinefolify, você concorda com estes termos. São curtos, leia com calma.

## O serviço

O Cinefolify ajuda você a acompanhar filmes e séries, escrever reviews e montar teorias. É gratuito e oferecido como está: fazemos o possível para mantê-lo no ar e sem erros, mas não garantimos que vai funcionar o tempo todo.

## Sua conta

- Você precisa ter 13 anos ou mais.
- Mantenha sua senha em segredo. O que for feito na sua conta é responsabilidade sua.
- Um nome de usuário que imite outra pessoa ou marca pode ser trocado ou removido.

## O que você publica

- O que você escreve continua sendo seu. Ao publicar, você nos autoriza a guardar e mostrar esse conteúdo dentro do app, conforme a visibilidade que você escolher.
- Marque spoilers. Quem ainda não viu o final agradece.
- Não publique conteúdo ilegal, discurso de ódio, assédio, ameaça, dados pessoais de outras pessoas, spam ou material de que você não tenha os direitos.
- Podemos remover conteúdo ou suspender contas que desrespeitem estes termos. Quando der, avisaremos o motivo.

## Dados de filmes e séries

Informações e imagens de filmes e séries vêm do TMDB. Este produto usa a API do TMDB, mas não é endossado nem certificado pelo TMDB. Os direitos dessas obras e imagens são de quem as detém.

## Encerrar

Você pode excluir a conta quando quiser, em Ajustes → Excluir conta. Também podemos encerrar o serviço; se isso acontecer, avisaremos com antecedência para você exportar sua lista.

## Responsabilidade

Na medida em que a lei permite, não respondemos por perdas indiretas causadas pelo uso do app, nem pelo conteúdo publicado por outras pessoas.

## Mudanças e contato

Se estes termos mudarem, avisaremos no app. Dúvidas: ${email}. Vale a lei brasileira.

Atualizados em ${LEGAL_UPDATED_AT}.`;

export function legalText(doc: LegalDoc, email: string = LEGAL_CONTACT_EMAIL): string {
  return doc === 'privacidade' ? privacy(email) : terms(email);
}

export function isLegalDoc(value: unknown): value is LegalDoc {
  return value === 'privacidade' || value === 'termos';
}
