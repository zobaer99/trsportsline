<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class GalleryItem extends Model
{
    protected $fillable = ['type','title','sport','front_image','back_image','color','accent','sort_order','is_active'];
    protected $casts = ['sort_order' => 'integer', 'is_active' => 'boolean'];
}
