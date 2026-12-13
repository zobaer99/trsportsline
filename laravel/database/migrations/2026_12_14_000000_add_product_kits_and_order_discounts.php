<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->json('kits')->nullable();
            $table->string('kit_color', 7)->nullable();
            $table->string('kit_accent', 7)->nullable();
        });
        Schema::table('orders', function (Blueprint $table) {
            $table->string('coupon_code', 50)->nullable();
            $table->unsignedInteger('discount')->default(0);
        });
        Schema::table('order_items', function (Blueprint $table) {
            $table->string('kit', 10)->default('home');
        });

        // Existing stores already have homepage sections, so the seeder will not add this one.
        if (DB::table('store_sections')->where('page', 'home')->exists() && !DB::table('store_sections')->where('page', 'home')->where('section_key', 'gallery')->exists()) {
            DB::table('store_sections')->insert([
                'page' => 'home', 'section_key' => 'gallery', 'title' => 'Our work.', 'subtitle' => 'Real kits we have designed, printed and delivered.',
                'sort_order' => 25, 'is_active' => true, 'created_at' => now(), 'updated_at' => now(),
            ]);
        }
    }

    public function down(): void
    {
        Schema::table('products', fn (Blueprint $table) => $table->dropColumn(['kits', 'kit_color', 'kit_accent']));
        Schema::table('orders', fn (Blueprint $table) => $table->dropColumn(['coupon_code', 'discount']));
        Schema::table('order_items', fn (Blueprint $table) => $table->dropColumn('kit'));
    }
};
