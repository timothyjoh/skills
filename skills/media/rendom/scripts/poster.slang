// The picture of the starter: a travel poster in flat inks. `film.picture` of scene.json names this file, which stands beside it.
// rendom's own gouache averages light over 50 pixels in draft and final: thin shadows vanish there, and edges leave ghosts.
//
// A surface shows its own colour in one of four tones, by how the key light meets it: deep, shade, mid, lit (the same as its colour).
// A surface with `glow` shows its own colour and no tone. Every value is under film.picture_values, colours in sRGB 0 to 1.
import film;
import hit;
import finished;
import names;

// 0 below `at`, 1 above, one pixel soft or a little more.
float cut(float at, float x) { return smoothstep(at - 0.012, at + 0.012, x); }
float3 seen(float3 linear_) { return pow(saturate(linear_), 1.0 / 2.2); }

float3 sky(float3 way)
{
    float up = degrees(asin(clamp(way.z, -1.0, 1.0))), soft = 0.03;
    float3 at = filmValue3(LOOK_SKY_AT), col = filmValue3(LOOK_SKY_1);
    col = lerp(col, filmValue3(LOOK_SKY_2), smoothstep(at.x - soft, at.x + soft, up));
    col = lerp(col, filmValue3(LOOK_SKY_3), smoothstep(at.y - soft, at.y + soft, up));
    return lerp(col, filmValue3(LOOK_SKY_4), smoothstep(at.z - soft, at.z + soft, up));
}

float3 inks(Part part)
{
    if (part.object == 0) return sky(normalize(part.home));
    float3 own = seen(part.albedo);
    if (part.emissive) return own;
    float3 key = picture.sun.w > 0.5 ? normalize(picture.sun.xyz) : normalize(float3(-0.6, -0.2, 0.6)), n = normalize(part.normal + 1e-6);
    float soft = dot(n, key) * 0.5 + 0.5 + n.z * 0.10;       // the form inside the shadow
    float3 tone = lerp(filmValue3(LOOK_DEEP), filmValue3(LOOK_SHADE), cut(0.36, soft));
    tone = lerp(tone, filmValue3(LOOK_MID), cut(0.62, soft) * cut(0.02, part.share));
    tone = lerp(tone, float3(1.0), cut(0.30, part.share));
    // Far land takes the colour of the sky in three flat steps.
    float far = part.depth / max(filmValue(LOOK_HAZE_FROM), 1.0);
    float haze = 0.16 * (cut(1.0, far) + cut(1.9, far) + cut(4.0, far));
    return lerp(own * tone, filmValue3(LOOK_HAZE), haze);
}

float tooth(int2 p)
{
    uint h = uint(p.x) * 374761393u ^ uint(p.y) * 668265263u;
    h = (h ^ (h >> 13u)) * 1274126177u;
    return float((h ^ (h >> 16u)) & 0xffffu) / 32767.5 - 1.0;
}

float3 film_picture(uint2 pixel, FilmMoment moment)
{
    int2 p = int2(pixel);
    float3 col = float3(0.0);
    float all = 0.0;
    for (uint i = 0; i < PICTURE_PARTS; ++i)
    {
        Part part = picturePart(p, i);
        if (part.cover <= 0.0) continue;
        col += part.cover * inks(part);
        all += part.cover;
    }
    col /= max(all, 1e-4);
    float2 off = (float2(pixel) + 0.5) / float2(picture.size) - 0.5;
    int2 paper = int2(floor(float2(pixel) / max(picture.unit * 1.6, 1.0)));
    return saturate(col * (1.0 - 0.30 * dot(off, off)) * (1.0 + 0.05 * filmValue(LOOK_GRAIN) * tooth(paper)));
}
