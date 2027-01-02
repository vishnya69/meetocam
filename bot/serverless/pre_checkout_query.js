import { api } from 'sdk';

// Последняя проверка перед оплатой звёздами. Без этого файла Телеграм отменит любой платёж через 10 секунд.
// @BotFather, бот, Serverless, Handlers, pre_checkout_query.js
export default async function (query) {
  const ok = query.currency === 'XTR' && /^(video|photo)(\.web)?$/.test(query.invoice_payload);
  await api.answerPreCheckoutQuery({
    pre_checkout_query_id: query.id,
    ok,
    ...(ok ? {} : { error_message: 'Такой плёнки нет. Открой MeetoCam и попробуй ещё раз.' }),
  });
}
