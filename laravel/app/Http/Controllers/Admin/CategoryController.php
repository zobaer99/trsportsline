<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class CategoryController extends Controller
{
    public function index(): JsonResponse { return response()->json(['data' => Category::orderBy('sort_order')->orderBy('id')->get()]); }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validated($request);
        $data['slug'] = Str::slug($data['name']);
        if (Category::where('slug', $data['slug'])->exists()) return response()->json(['message' => 'A category with this name already exists.'], 422);
        return response()->json(['data' => Category::create($data)], 201);
    }

    public function show(Category $category): JsonResponse { return response()->json(['data' => $category]); }

    public function update(Request $request, Category $category): JsonResponse
    {
        $data = $this->validated($request, $category);
        // The slug stays the same on rename so shared links keep working. Products follow the new name.
        DB::transaction(function () use ($category, $data) {
            if (isset($data['name']) && $data['name'] !== $category->name) Product::where('category', $category->name)->update(['category' => $data['name']]);
            $category->update($data);
        });
        return response()->json(['data' => $category->fresh()]);
    }

    /** Products are kept; they stay visible under "All". */
    public function destroy(Category $category): JsonResponse { $category->delete(); return response()->json(['message' => 'Category deleted']); }

    private function validated(Request $request, ?Category $category = null): array
    {
        return $request->validate([
            'name' => [$category ? 'sometimes' : 'required', 'string', 'max:80', Rule::unique('categories', 'name')->ignore($category?->id)],
            'description' => ['nullable', 'string', 'max:500'],
            'sort_order' => ['sometimes', 'integer', 'min:0', 'max:65000'],
            'is_active' => ['sometimes', 'boolean'],
        ]);
    }
}
