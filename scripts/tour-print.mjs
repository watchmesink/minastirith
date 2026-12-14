// Use the shot boundaries from the live tour. A player can jump to a
// courtyard without any printed titles, timecodes or UI in the image.
import { execFileSync } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

const titles={
  brook:'Ручей у дороги в Харлонд', arrival:'Белый город', track:'Дорога через сады',
  gate:'Великие ворота', tenements:'Жилые этажи первого круга', 'paved-way':'Подъём к третьим воротам',
  potters:'Гончарный ряд', terraces:'Семь кругов', ridge:'Дорога к Рат Динен',
  'seventh-gate':'Седьмые ворота', tree:'Белое Древо', throne:'Зал королей',
  watch:'Над Цитаделью', 'high-ledge':'С уступа Миндоллуина', riverbank:'Берег Андуина',
  afterglow:'Последний свет'
};

export async function finishPrint(raw,mp4,plan){
  const {fps,shots,frames,config}=plan;
  const meta=join(dirname(raw),'chapters.ffmeta');
  const chapters=shots.map(({view,first,count})=>{
    if(!titles[view])throw Error('Missing chapter name for '+view);
    return ['[CHAPTER]','TIMEBASE=1/'+fps,'START='+first,'END='+(first+count),'title='+titles[view]].join('\n');
  });
  await writeFile(meta,[';FFMETADATA1','title=Минас-Тирит · Семь кругов',...chapters,''].join('\n'));
  // Annex B has no container timestamps. The shutter owns the time base,
  // even when a hardware encoder put the display refresh rate in its SPS.
  const scale=fps*1000;
  execFileSync('ffmpeg',['-v','error','-r',String(fps),'-f','h264','-i',raw,
    '-f','ffmetadata','-i',meta,'-map','0:v:0','-map_metadata','1','-map_chapters','1',
    '-an','-c:v','copy','-bsf:v',`setts=ts=N*1000:duration=1000:time_base=1/${scale}`,
    '-video_track_timescale',String(scale),'-movflags','+faststart',mp4]);
  const data=JSON.parse(execFileSync('ffprobe',['-v','error','-select_streams','v:0','-show_entries',
    'stream=width,height,nb_frames,duration,r_frame_rate:chapter=start_time,end_time:chapter_tags=title',
    '-of','json',mp4]));
  const [track]=data.streams;
  if(track.width!==config.width||track.height!==config.height||+track.nb_frames!==frames||
      track.r_frame_rate!==fps+'/1'||Math.abs(track.duration-frames/fps)>.001||
      data.chapters.length!==shots.length)throw Error(JSON.stringify(data));
  for(const [i,chapter] of data.chapters.entries()){
    const shot=shots[i];
    if(chapter.tags.title!==titles[shot.view]||Math.abs(chapter.start_time-shot.first/fps)>.001||
        Math.abs(chapter.end_time-(shot.first+shot.count)/fps)>.001)
      throw Error('Wrong chapter boundary for '+shot.view);
    shot.title=chapter.tags.title;
  }
  return track;
}
