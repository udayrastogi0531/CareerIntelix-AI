const TOKEN_PATTERN =
  /(%[^\n]*)|(\\(?:begin|end)\s*\{[^}]*\})|(\\(?:[a-zA-Z@]+|.)\*?)|(\$\$?[^$]*\$\$?)|([{}[\]])/g;

/**
 * Tokenize LaTeX source into safe typed spans so components can render pure
 * React elements without HTML string assembly or dangerouslySetInnerHTML.
 */
export const highlightLatexTokens = (source) => {
  const text = String(source ?? "");
  const tokens = [];
  let lastIndex = 0;

  TOKEN_PATTERN.lastIndex = 0;
  let match;
  while ((match = TOKEN_PATTERN.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ className: "", text: text.slice(lastIndex, match.index) });
    }
    const [token, comment, environment, command, math, brace] = match;

    if (comment) {
      tokens.push({ className: "tok-comment", text: token });
    } else if (environment) {
      tokens.push({ className: "tok-env", text: token });
    } else if (command) {
      tokens.push({ className: "tok-command", text: token });
    } else if (math) {
      tokens.push({ className: "tok-math", text: token });
    } else if (brace) {
      tokens.push({ className: "tok-brace", text: token });
    } else {
      tokens.push({ className: "", text: token });
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    tokens.push({ className: "", text: text.slice(lastIndex) });
  }

  return tokens;
};
