<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Product extends Model
{
    protected $fillable = ['slug','name','club','category','description','price','compare_at_price','image_url','back_image_url','gallery_images','badge','edition','variants','stock','is_active','meta_title','meta_description','rating_value','review_count','kits','kit_color','kit_accent'];
    protected $casts = ['variants' => 'array', 'gallery_images' => 'array', 'kits' => 'array', 'is_active' => 'boolean', 'price' => 'integer', 'compare_at_price' => 'integer', 'stock' => 'integer', 'rating_value' => 'decimal:1', 'review_count' => 'integer'];
    /** What buyers may see: active products whose category has not been switched off. */
    public function scopeVisible(Builder $query): Builder
    {
        return $query->where('is_active', true)->whereNotIn('category', Category::query()->where('is_active', false)->select('name'));
    }
    public function orderItems(): HasMany { return $this->hasMany(OrderItem::class); }
}
