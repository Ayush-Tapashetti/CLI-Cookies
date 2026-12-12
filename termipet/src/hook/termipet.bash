# termipet hook for bash
case $- in *i*) ;; *) return 0 ;; esac
declare -F _termipet_precmd >/dev/null && return 0
_termipet_ran=0
_termipet_last=''
_termipet_line=''

_termipet_load() {
  local f="${TERMIPET_HOME:-$HOME/.termipet}/prompt.txt"
  _termipet_line=''
  [[ -r $f ]] && IFS= read -r _termipet_line < "$f"
}
_termipet_precmd() {
  local code=$? entry num cmd ran=0
  entry=$(HISTTIMEFORMAT='' builtin history 1)
  if [[ $entry =~ ^[[:space:]]*([0-9]+)[*]?[[:space:]]+(.*)$ ]]; then
    num=${BASH_REMATCH[1]} cmd=${BASH_REMATCH[2]}
    if (( BASH_VERSINFO[0] > 4 || (BASH_VERSINFO[0] == 4 && BASH_VERSINFO[1] >= 4) )); then
      ran=$_termipet_ran      # set by PS0, so repeated commands still count
    elif [[ -n $_termipet_last && $num != "$_termipet_last" ]]; then
      ran=1                   # older bash (macOS /bin/bash)
    fi
    _termipet_last=$num
    if (( ran )) && [[ ${TERMIPET_DISABLE:-0} != 1 ]]; then
      ( printf '%s' "$cmd" | command termipet record --exit "$code" >/dev/null 2>&1 & )
    fi
  fi
  _termipet_ran=0
  _termipet_load
  return $code
}

# Runs in the current shell just before each command; prints nothing.
PS0='${_termipet_none[$((_termipet_ran=1, 0))]-}'"${PS0-}"
PROMPT_COMMAND="_termipet_precmd${PROMPT_COMMAND:+;$PROMPT_COMMAND}"
PS1='${_termipet_line:+$_termipet_line }'"$PS1"
_termipet_load
