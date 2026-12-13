<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\GalleryItem;
use App\Models\HeroBanner;
use App\Models\Product;
use App\Models\CustomerReview;
use App\Models\StoreSection;
use App\Models\StoreSetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class MediaController extends Controller
{
    public function index(): JsonResponse
    {
        $files = collect(Storage::disk('public')->files('storefront'))->map(fn ($path) => [
            'name' => basename($path),
            'path' => $path,
            'url' => Storage::disk('public')->url($path),
            'size' => Storage::disk('public')->size($path),
        ])->sortByDesc('name')->values();
        return response()->json(['data' => $files]);
    }

    public function destroy(string $name): JsonResponse
    {
        $name = basename($name);
        $disk = Storage::disk('public');
        if (!$disk->exists('storefront/'.$name)) return response()->json(['message' => 'Image not found.'], 404);

        // Do not leave a broken picture behind on the storefront.
        $uses = fn ($rows) => str_contains((string) json_encode($rows, JSON_UNESCAPED_SLASHES), $name);
        $places = array_keys(array_filter([
            'Products' => $uses(Product::get()), 'Gallery' => $uses(GalleryItem::get()), 'Hero banners' => $uses(HeroBanner::get()),
            'Page sections' => $uses(StoreSection::get()), 'Reviews' => $uses(CustomerReview::get()), 'Store settings' => $uses(StoreSetting::pluck('value')),
        ]));
        if ($places) return response()->json(['message' => 'This image is still used in: '.implode(', ', $places).'. Remove it there first.'], 422);

        $disk->delete('storefront/'.$name);
        return response()->json(['message' => 'Image deleted']);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate(['file' => ['required','file','image','mimes:jpg,jpeg,png,webp','max:10240']]);
        $path = $data['file']->storePublicly('storefront', 'public');
        return response()->json(['data' => [
            'name' => basename($path),
            'path' => $path,
            'url' => Storage::disk('public')->url($path),
            'size' => Storage::disk('public')->size($path),
        ]], 201);
    }
}
