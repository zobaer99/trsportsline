<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\GalleryItem;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class GalleryController extends Controller
{
    public function index(): JsonResponse { return response()->json(['data' => GalleryItem::orderBy('sort_order')->orderBy('id')->get()]); }
    public function store(Request $request): JsonResponse { return response()->json(['data' => GalleryItem::create($this->validated($request))], 201); }
    public function show(GalleryItem $item): JsonResponse { return response()->json(['data' => $item]); }
    public function update(Request $request, GalleryItem $item): JsonResponse { $item->update($this->validated($request, true)); return response()->json(['data' => $item->fresh()]); }
    public function destroy(GalleryItem $item): JsonResponse { $item->delete(); return response()->json(['message' => 'Gallery photo deleted']); }

    private function validated(Request $request, bool $partial = false): array
    {
        $required = $partial ? 'sometimes' : 'required';
        return $request->validate([
            'type' => [$required,'in:jersey,team,banner'], 'title' => [$required,'string','max:180'], 'sport' => ['nullable','string','max:40'],
            'front_image' => [$required,'string','max:2048'], 'back_image' => ['nullable','string','max:2048'],
            'color' => ['nullable','regex:/^#[0-9a-fA-F]{6}$/'], 'accent' => ['nullable','regex:/^#[0-9a-fA-F]{6}$/'],
            'sort_order' => ['sometimes','integer','min:0','max:65000'], 'is_active' => ['sometimes','boolean'],
        ]);
    }
}
