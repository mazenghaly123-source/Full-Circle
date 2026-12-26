// The Fabrics page's swatches, each a picture of its own (src/data/library.ts, swatchFiles).
import type { APIRoute, GetStaticPaths } from 'astro';
import { swatchFiles } from '../../data/library';

export const getStaticPaths: GetStaticPaths = () => swatchFiles().map(({ name, svg }) => ({ params: { name }, props: { svg } }));

export const GET: APIRoute = ({ props }) => new Response(props.svg, { headers: { 'Content-Type': 'image/svg+xml' } });
