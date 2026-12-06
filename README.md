# Harsh Prajapati · Portfolio

Junior machine learning engineer in Paris. I train models that find things in images, then test them until I know where they go wrong.

**Live site:** https://harshbaee.github.io/

## Projects on the page

- **Safety monitoring at L&T**: YOLO models that check safety gear on site cameras, from my machine learning internship.
- **NutriMind AI**: an app for eating well on a budget, with three models I trained myself: meal photos (94% right dish first), food search and a coach. For now GPT answers questions and plans the week, until my own model takes over. Preview: [nutrimind-ai-showcase](https://harshbaee.github.io/nutrimind-ai-showcase/) (the code is private)
- **pix2pix against CycleGAN**: my master's thesis on turning car outlines into photos.
- **Driver monitoring**: YOLOv8 against YOLOv9 on a driver camera. Code: [Driver_monitoring_yolo](https://github.com/harshbaee/Driver_monitoring_yolo)
- **Air pollution with Spark**: cleaning, studying and predicting 500,000 readings with Scala and Spark. Code: [Pollution_Realistic](https://github.com/harshbaee/Pollution_Realistic)
- **A year of a hotel's data**: my data analyst internship, in Python and Power BI. Preview: [hotel-analysis-preview](https://harshbaee.github.io/hotel-analysis-preview/)

## How it is built

A static page in HTML, CSS and plain JavaScript; the page itself has no build step.

- **Motion:** GSAP (ScrollTrigger, Draggable, SplitText, ScrambleText).
- **`js/pose.js`:** the pose skeleton in the first screen, drawn on a plain canvas.
- **`js/fx.js`:** the 3D and shader pieces (the skills planets, the mill wheel, the liquid-glass title, ThreeUI's pixel ribbon and button), built with React Three Fiber in a separate project.

To view it on your computer, run `python -m http.server` in this folder and open http://localhost:8000.

## Rights

© 2026 Harsh Prajapati. All rights reserved. GSAP is © GreenSock and is used under its standard licence.
