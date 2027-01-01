-- The live helmet app runs without the FastAPI server, and checks only part of each video.
-- Say so in its project and its post. Text already rewritten in the Studio is left alone.
update public.api_project
set description = description || E'\n\nThe live app is a lighter version: the dashboard runs the model itself, without the server, and checks about 3 frames per second for the first 20 seconds of a video.'
where github_url = 'https://github.com/subedikaruna/helmet-prediction'
  and description like '%A FastAPI server does the detection%'
  and description not like '%The live app is a lighter version%';

update public.api_blogpost
set description_3 = description_3 || E'\n\nThe live app is a lighter version. The dashboard runs the model itself, without the server, because a free web host runs only one program for it.'
where slug = 'helmet-detection-with-yolo'
  and description_3 like '%A FastAPI server loads the model once%'
  and description_3 not like '%The live app is a lighter version%';

update public.api_blogpost
set description_4 = description_4 || E'\n\nThe live app checks about 3 frames per second, for the first 20 seconds, so that the free host can keep up.'
where slug = 'helmet-detection-with-yolo'
  and description_4 like '%The server reads one frame%'
  and description_4 not like '%The live app checks about 3 frames%';
