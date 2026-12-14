// As curvas do site, num lugar só (as mesmas de tokens.css):
//   out     entradas: ataque rápido e pouso longo (expo.out)
//   in      saídas: segura e acelera (power3.in), sempre mais curta que a entrada
//   studio  a luz do estúdio: parada, arranque forte, chega macia (faixa do loader, cortinas, fendas das fotos)
import { gsap } from 'gsap';
import { CustomEase } from 'gsap/CustomEase';

gsap.registerPlugin(CustomEase);
CustomEase.create('studio', 'M0,0 C0.7,0 0.13,1 1,1');

export const EASE = { out: 'expo.out', in: 'power3.in', studio: 'studio', io: 'expo.inOut' };
