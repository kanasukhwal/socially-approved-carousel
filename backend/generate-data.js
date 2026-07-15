// Generates the dummy video dataset used by the API.
// Run: node generate-data.js
const fs = require('fs');
const path = require('path');

const sources = [
  { file: 'BigBuckBunny.mp4', title: 'Big Buck Bunny', desc: 'A giant rabbit deals with three bullying rodents, in the most gentle way possible.' },
  { file: 'ElephantsDream.mp4', title: 'Elephants Dream', desc: 'The first open movie ever made, a surreal journey through a strange machine world.' },
  { file: 'ForBiggerBlazes.mp4', title: 'For Bigger Blazes', desc: 'Introducing Chromecast, the easiest way to enjoy online video on your TV.' },
  { file: 'ForBiggerEscapes.mp4', title: 'For Bigger Escapes', desc: 'Chromecast helps you escape the daily grind, one binge session at a time.' },
  { file: 'ForBiggerFun.mp4', title: 'For Bigger Fun', desc: 'Get more fun into your life with Chromecast, streaming from any device.' },
  { file: 'ForBiggerJoyrides.mp4', title: 'For Bigger Joyrides', desc: 'Take your favorite content along for the ride with Chromecast.' },
  { file: 'ForBiggerMeltdowns.mp4', title: 'For Bigger Meltdowns', desc: 'When things get overwhelming, Chromecast is here to help you unwind.' },
  { file: 'Sintel.mp4', title: 'Sintel', desc: 'A lonely young woman goes on a journey to find a baby dragon she helped raise.' },
  { file: 'SubaruOutbackOnStreetAndDirt.mp4', title: 'Subaru Outback', desc: 'On the street and on the dirt, the Outback handles it all.' },
  { file: 'TearsOfSteel.mp4', title: 'Tears of Steel', desc: 'In a future Amsterdam, a group of warriors and scientists battle robots.' },
  { file: 'VolkswagenGTIReview.mp4', title: 'VW GTI Review', desc: 'A closer look at what makes the GTI a hot hatch favorite.' },
  { file: 'WeAreGoingOnBullrun.mp4', title: 'We Are Going On Bullrun', desc: 'The Bullrun rally brings together some of the wildest cars on the planet.' },
  { file: 'WhatCarCanYouGetForAGrand.mp4', title: 'A Grand Car Hunt', desc: 'Exploring what kind of car a thousand bucks can actually get you.' },
];

const BASE = 'https://storage.googleapis.com/gtv-videos-bucket/sample';
const TOTAL = 36;
const authors = ['@aarav.k', '@meera.s', '@rohit.travels', '@priya_vlogs', '@kabir.rides', '@sneha.eats', '@dev.codes', '@isha.art', '@vikram.fit', '@nina.reads'];

const videos = [];
for (let i = 0; i < TOTAL; i++) {
  const src = sources[i % sources.length];
  const id = `vid_${String(i + 1).padStart(3, '0')}`;
  const repeatNum = Math.floor(i / sources.length) + 1;
  videos.push({
    id,
    title: repeatNum > 1 ? `${src.title} #${repeatNum}` : src.title,
    description: src.desc,
    author: authors[i % authors.length],
    url: `${BASE}/${src.file}`,
    thumbnail: `https://picsum.photos/seed/${id}/400/600`,
    likes: Math.floor(Math.random() * 900) + 20,
    shares: Math.floor(Math.random() * 200),
    comments: [],
  });
}

fs.writeFileSync(path.join(__dirname, 'data', 'videos.json'), JSON.stringify(videos, null, 2));
console.log(`Generated ${videos.length} dummy videos into data/videos.json`);
