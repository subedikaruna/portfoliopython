-- The chatbot now also has an online version, which uses a cloud AI service.
-- Say so in its project and its post. Text already changed in the Studio is left alone.
update public.api_project
set description = replace(description,
  'A chatbot that runs on your own computer, so your messages are not sent to a cloud service and there are no credits to buy.',
  'A chatbot that runs on your own computer, so your messages are not sent to a cloud service and there are no credits to buy. The live demo is the exception: it runs online, so its messages go to a cloud AI service.')
where github_url = 'https://github.com/subedikaruna/ai-chat-bot'
  and description not like '%The live demo is the exception%';

update public.api_blogpost
set description_1 = replace(description_1,
  'It also means there is no API key to buy and no credits that run out.',
  'It also means there is no API key to buy and no credits that run out.

The live demo is the exception. Its free web host does not run Ollama, so the online version sends messages to a cloud AI service.')
where slug = 'local-ai-chatbot-with-ollama'
  and description_1 not like '%The live demo is the exception%';
