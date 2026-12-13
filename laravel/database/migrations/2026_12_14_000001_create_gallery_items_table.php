<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('gallery_items', function (Blueprint $table) {
            $table->id();
            $table->string('type', 10)->index(); // jersey, team or banner
            $table->string('title', 180);
            $table->string('sport', 40)->nullable();
            $table->string('front_image', 2048);
            $table->string('back_image', 2048)->nullable();
            $table->string('color', 7)->nullable();
            $table->string('accent', 7)->nullable();
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('gallery_items');
    }
};
