import * as THREE from 'three';
import { useLoader } from '@react-three/fiber';
import { useLayoutEffect } from 'react';
import type { TexKey } from '../data/bodies';

import sun from '../assets/tex/sun.jpg';
import mercury from '../assets/tex/mercury.jpg';
import venus from '../assets/tex/venus_atmosphere.jpg';
import venusSurface from '../assets/tex/venus_surface.jpg';
import earthDay from '../assets/tex/earth_daymap.jpg';
import earthNight from '../assets/tex/earth_nightmap.jpg';
import earthClouds from '../assets/tex/earth_clouds.jpg';
import moon from '../assets/tex/moon.jpg';
import mars from '../assets/tex/mars.jpg';
import jupiter from '../assets/tex/jupiter.jpg';
import saturn from '../assets/tex/saturn.jpg';
import saturnRing from '../assets/tex/saturn_ring_alpha.png';
import uranus from '../assets/tex/uranus.jpg';
import neptune from '../assets/tex/neptune.jpg';
import pluto from '../assets/tex/pluto.jpg';
import io from '../assets/tex/io.jpg';
import europa from '../assets/tex/europa.jpg';
import titan from '../assets/tex/titan.jpg';
import rockGrey from '../assets/tex/ceres_fictional.jpg';
import ice from '../assets/tex/eris_fictional.jpg';
import rockBrown from '../assets/tex/makemake_fictional.jpg';
import pale from '../assets/tex/haumea_fictional.jpg';
import stars from '../assets/tex/stars_milky_way.jpg';

export const TEX: Record<TexKey, string> = {
  sun, mercury, venus, venusSurface, earthDay, earthNight, earthClouds, moon, mars, jupiter, saturn, saturnRing,
  uranus, neptune, pluto, io, europa, titan, rockGrey, ice, rockBrown, pale, stars,
};

/** Loads a colour texture (sRGB) with anisotropic filtering. Suspends while loading. */
export function useTex(key: TexKey, srgb = true): THREE.Texture {
  const tex = useLoader(THREE.TextureLoader, TEX[key]);
  useLayoutEffect(() => {
    const cs = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    if (tex.colorSpace !== cs || tex.anisotropy < 8) {
      tex.colorSpace = cs;
      tex.anisotropy = 8;
      tex.needsUpdate = true;
    }
  }, [tex, srgb]);
  return tex;
}

export const ALL_TEXTURE_URLS = Object.values(TEX);
