# Black Webhook Builder

Site estático para enviar mensagens em canais do Discord através de webhook.

## Funções

- Caixa de mensagem principal
- Embed organizado
- Campos extras no embed
- Botões com link
- Prévia estilo Discord
- Copiar JSON
- Envio direto por webhook
- Menções bloqueadas por padrão
- Template salvo no navegador

## Como publicar no GitHub Pages

1. Crie um repositório no GitHub.
2. Envie estes arquivos para a raiz do repositório:
   - `index.html`
   - `style.css`
   - `script.js`
   - `.nojekyll`
3. Vá em **Settings > Pages**.
4. Em **Build and deployment**, escolha:
   - Source: **Deploy from a branch**
   - Branch: **main**
   - Folder: **/root**
5. Clique em **Save**.
6. Abra o link gerado pelo GitHub Pages.

## Importante

Nunca deixe a URL do webhook salva direto no código público.
Cole a URL apenas no campo do painel quando for enviar.

Se o navegador bloquear o envio por CORS, use uma API/backend como proxy.
GitHub Pages hospeda apenas site estático, então não roda backend Node.js/PHP.
