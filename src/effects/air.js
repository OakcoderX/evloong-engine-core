import {patch} from './patch.js'
// Match the sky at the horizon. Vary extinction with altitude relative to
// the camera, and scatter warm light only on the solar side of the view.
export function aerial(s,solar){
 s.uniforms.airSun=solar
 const decl='varying vec3 airVector;\n'
 s.vertexShader=decl+patch(s.vertexShader,'#include <project_vertex>',`
  #include <project_vertex>
  airVector=mvPosition.xyz*mat3(viewMatrix);
 `)
 s.fragmentShader=decl+'uniform vec3 airSun;\n'+patch(s.fragmentShader,'#include <fog_fragment>',`
  #ifdef USE_FOG
   float path=length(airVector);
   vec3 rayDir=airVector/max(.001,path);
   float toward=max(0.,dot(rayDir,airSun));
   float heightLayer=exp(-clamp(airVector.y*.004,-.32,.42));
   float optical=path*fogDensity*heightLayer;
   // Hide only the outer streaming boundary, preserve detail on the long straight.
   optical+=.61*smoothstep(1030.,1520.,path)*smoothstep(.00041,.00073,fogDensity);
   float scatter=1.-exp(-optical*(.26+optical*.89));
   float warm=(1.-smoothstep(.23,.53,airSun.y))*pow(toward,9.);
   vec3 haze=fogColor*(vec3(.91,.971,1.04)+vec3(.36,.165,.023)*warm);
   gl_FragColor.rgb=mix(gl_FragColor.rgb,haze,scatter);
  #endif
 `)
}
