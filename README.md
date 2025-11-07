# Gerador de Senhas Seguras


Aplicação web simples para gerar senhas fortes.


## Como executar
1. Abrir `index.html` no navegador ou rodar `python -m http.server` e acessar `http://localhost:8000`.


## Recursos
- Seleção de tamanho (4–64)
- Incluir/excluir maiúsculas, minúsculas, números e símbolos
- Excluir caracteres ambíguos
- Cópia para área de transferência
- Medidor de força
- Baixar senha em .txt


## Segurança
- Usa `window.crypto.getRandomValues` para entropia.
- Não envia senhas para servidores.