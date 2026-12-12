# termipet hook for zsh
[[ -o interactive ]] || return 0
(( ${+functions[_termipet_precmd]} )) && return 0
autoload -Uz add-zsh-hook
setopt prompt_subst
typeset -g _termipet_cmd='' _termipet_line=''

_termipet_load() {
  local f="${TERMIPET_HOME:-$HOME/.termipet}/prompt.txt"
  _termipet_line=''
  [[ -r $f ]] && _termipet_line="$(<$f)"
}
_termipet_preexec() { _termipet_cmd=$1 }
_termipet_precmd() {
  local code=$?
  if [[ ${TERMIPET_DISABLE:-0} != 1 && -n $_termipet_cmd ]]; then
    # stdin, not arguments, so the command never shows up in `ps`
    ( print -rn -- "$_termipet_cmd" | command termipet record --exit $code >/dev/null 2>&1 & )
  fi
  _termipet_cmd=''
  _termipet_load
  return $code
}

add-zsh-hook preexec _termipet_preexec
add-zsh-hook precmd _termipet_precmd
_termipet_load
PROMPT='${_termipet_line:+$_termipet_line }'"$PROMPT"
