<?php

namespace Database\Seeders;

use App\Models\GalleryItem;
use Illuminate\Database\Seeder;

/** Safe to run on a live store: it only fills an empty gallery. */
class GallerySeeder extends Seeder
{
    public function run(): void
    {
        if (GalleryItem::exists()) return;

        // The image files ship with the website in public/gallery.
        $items = [
            ['jersey', 'Rave · Black & Gold', 'Football', '/gallery/rave-black-front.webp', '/gallery/rave-black-back.webp', '#16161a', '#e8cf9a'],
            ['jersey', 'Rave · Match Red', 'Football', '/gallery/rave-red-front.webp', '/gallery/rave-red-back.webp', '#d6123c', '#f4e4cf'],
            ['jersey', 'Falcons · City Blue', 'Football', '/gallery/falcons-blue-front.webp', '/gallery/falcons-blue-back.webp', '#12508a', '#f0a32c'],
            ['jersey', 'Grand Prairie CC · White', 'Cricket', '/gallery/gpcc-white-front.webp', null, '#f4f4f2', '#f0641e'],
            ['jersey', 'Grand Prairie CC · Sunset', 'Cricket', '/gallery/gpcc-red-front.webp', null, '#e8231f', '#141414'],
            ['jersey', 'Heritage Cross', 'Football', '/gallery/heritage-white-front.webp', null, '#f2f0ec', '#b3123f'],
            ['jersey', 'Sky Heritage', 'Football', '/gallery/sky-heritage-front.webp', null, '#56c2ee', '#14245a'],
            ['jersey', 'Teal Player Edition', 'Football', '/gallery/teal-player-front.webp', null, '#10393f', '#f2f2f2'],
            ['team', 'Match night in red', null, '/gallery/team-red-night.webp', null, null, null],
            ['team', 'Grand Prairie Cricket Club', null, '/gallery/team-cricket-squad.webp', null, null, null],
            ['team', 'Names and numbers, printed to order', null, '/gallery/team-smith-kits.webp', null, null, null],
            ['team', 'Squad in blue', null, '/gallery/team-blue-sunset.webp', null, null, null],
            ['team', 'One team, one kit', null, '/gallery/team-red-squad.webp', null, null, null],
            ['team', 'Name and number on the field', null, '/gallery/team-cricket-back.webp', null, null, null],
            ['banner', 'Player edition club jerseys by TR Sports Line', null, '/gallery/banner-player-edition.webp', null, null, null],
        ];

        foreach ($items as $order => [$type, $title, $sport, $front, $back, $color, $accent]) {
            GalleryItem::create(['type' => $type, 'title' => $title, 'sport' => $sport, 'front_image' => $front, 'back_image' => $back, 'color' => $color, 'accent' => $accent, 'sort_order' => ($order + 1) * 10, 'is_active' => true]);
        }
    }
}
