// Only a separately written public summary can cross the GitHub boundary.
// The private /task body and voice messages are not inputs to this module.
export const OWNER_GITHUB_PROMPT='GitHub → Dot. Ответьте кратким текстом, который можно опубликовать в открытом GitHub. Не указывайте имена, контакты, ссылки, данные клиентов или секреты. Бот покажет текст перед публикацией.';
export const OWNER_GITHUB_CALLBACK=/^hh-gh:p:([\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12})$/i;
const risky=/(?:https?:|www\.|[@<>\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]|\p{Cf}|\b(?:sk-|gh[pousr]_|github_pat_|AIza|eyJ[a-zA-Z0-9_-]{12})|(?:^|[^\p{L}\p{N}_])(?:password|secret|token|пароль|секрет|токен)\s*[:=]|(?:\d[ .()\-+]?){7,})/iu;
export function publicOwnerGithubSummary(value){
 if(typeof value!=='string'||value.length>430||risky.test(value))return null;
 const summary=value.normalize('NFKC').trim().replace(/ {2,}/g,' ');
 if(summary.length<12||summary.length>400||risky.test(summary)||!/[\p{L}]{4}/u.test(summary))return null;
 return summary;
}
export function ownerGithubPreview(draftId,summary){
 const cb='hh-gh:p:'+draftId;
 if(!OWNER_GITHUB_CALLBACK.test(cb)||publicOwnerGithubSummary(summary)!==summary)throw Error('OWNER_GITHUB_PREVIEW_INVALID');
 return {text:'Публичный черновик GitHub (репозиторий books):\n\n'+summary+'\n\nПроверьте, что здесь нет личных или конфиденциальных данных. Исходные заметки и вложения не публикуются.',
  reply_markup:{inline_keyboard:[[{text:'Подтвердить для GitHub → Dot',callback_data:cb}]]}};
}
