<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class OrderItem extends Model
{
    protected $fillable = ['product_id','product_name','kit','size','edition','custom_name','custom_number','patches','quantity','unit_price','line_total'];
    protected $casts = ['patches' => 'array','quantity' => 'integer','unit_price' => 'integer','line_total' => 'integer'];
    public function product(): BelongsTo { return $this->belongsTo(Product::class); }
}
