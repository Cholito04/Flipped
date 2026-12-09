from decimal import ROUND_DOWN, Decimal
from ninja.errors import HttpError
from django.db import transaction
from datetime import timedelta
from ninja import Router, Query
from . import schemas, models
from ninja_simple_jwt.auth.ninja_auth import HttpJwtAuth
from django.shortcuts import get_object_or_404
from typing import List
from django.contrib.auth import get_user_model
from django.utils import timezone
from ninja import File, UploadedFile
from django.db.models import (
    Avg,
    Count,
    DecimalField,
    DurationField,
    ExpressionWrapper,
    F,
    Sum,
)

router = Router(auth=HttpJwtAuth(), tags=["inventory"])
User = get_user_model()


@router.post("/items",  response=schemas.ItemOut, summary="Create Item",
             description="Creates a new item in a user's inventory")
def create_item(request, payload: schemas.ItemIn):
    user = get_object_or_404(User, id=request.user.id)
    brand = get_object_or_404(
        models.Brand,
        id=payload.brand_id,
        user=user
    )

    style = get_object_or_404(
        models.Style,
        id=payload.style_id,
        user=user
    )

    store = get_object_or_404(
        models.Store,
        id=payload.store_id,
        user=user
    )

    item = models.Item.objects.create(
        user=user,
        brand=brand,
        style=style,
        size=payload.size,
        category=payload.category,
        store=store,
        price_bought=payload.price_bought,
        price_sold=payload.price_sold,
        status=payload.status,
    )

    return item


@router.post("/items/{int:item_id}/image", response=schemas.ItemOut)
def upload_item_image(request, item_id: int, image: UploadedFile = File(...)):
    item = get_object_or_404(models.Item, id=item_id, user=request.user)
    if not (image.content_type or "").startswith("image/"):
        raise HttpError(400, "File must be an image")
    if image.size > 5 * 1024 * 1024:
        raise HttpError(400, "Image must be under 5 MB")
    item.image.save(image.name, image, save=True)
    return item


@router.delete("/items/{int:item_id}")
def delete_item(request, item_id: int):
    item = get_object_or_404(
        models.Item,
        id=item_id,
        user=request.user
    )

    item.delete()

    return {"success": True}


@router.get("/items/{int:item_id}", response=schemas.ItemOut, summary="Get Item",
            description="Retrieve an item from a user's inventory")
def get_item(request, item_id: int):
    item = get_object_or_404(models.Item, id=item_id, user=request.user)
    return item


@router.get("/items", response=List[schemas.ItemOut])
def list_items(request, filters: schemas.ItemFilterSchema = Query(...)):
    items = models.Item.objects.filter(user=request.user)
    return filters.filter(items)


FK_MODELS = {
    "brand_id": ("brand", models.Brand),
    "style_id": ("style", models.Style),
    "store_id": ("store", models.Store),
}


@router.patch("/items/{int:item_id}", response=schemas.ItemOut)
def update_item(request, item_id: int, payload: schemas.ItemUpdate):
    item = get_object_or_404(models.Item, id=item_id, user=request.user)
    was_sold = item.status == "sold"

    for attr, value in payload.dict(exclude_unset=True).items():
        if attr in FK_MODELS:
            field, model = FK_MODELS[attr]
            setattr(item, field, get_object_or_404(model, id=value, user=request.user))
        else:
            setattr(item, attr, value)

    # Validate and fix up derived fields once, after everything is applied
    if item.status == "sold":
        if item.price_sold is None:
            raise HttpError(400, "Sold items need a sold price")
        if not was_sold:
            item.sold_at = timezone.now()
    else:
        item.sold_at = None
        item.sold_platform = None

    item.save()
    return item


@router.post("/items/bulk", response=List[schemas.ItemOut], summary="Bulk create items")
def bulk_create_items(request, payload: schemas.ItemBulkIn):
    qty = len(payload.items)
    if not 1 <= qty <= 500:
        raise HttpError(400, "Add between 1 and 500 items")
    row_prices = [r.price for r in payload.items]

    if (payload.total_price is not None and payload.total_price < 0) or any(
        p is not None and p < 0 for p in row_prices
    ):
        raise HttpError(400, "Prices can't be negative")
    if payload.total_price is not None and any(p is not None for p in row_prices):
        raise HttpError(400, "Send a total price or per-item prices, not both")
    if payload.status == "sold":
        raise HttpError(400, "Bulk items can't be added as sold")

    store = get_object_or_404(models.Store, id=payload.store_id,
                              user_id=request.user.id)

    brand_ids = {r.brand_id for r in payload.items}
    style_ids = {r.style_id for r in payload.items}
    brands = {b.id: b for b in models.Brand.objects.filter(user_id=request.user.id, id__in=brand_ids)}
    styles = {s.id: s for s in models.Style.objects.filter(user_id=request.user.id, id__in=style_ids)}
    if len(brands) != len(brand_ids) or len(styles) != len(style_ids):
        raise HttpError(400, "Invalid brand or style")

    if payload.total_price is not None:
        # split evenly, then hand out leftover cents so the total is exact
        base = (payload.total_price / qty).quantize(Decimal("0.01"), rounding=ROUND_DOWN)
        prices = [base] * qty
        for i in range(int((payload.total_price - base * qty) * 100)):
            prices[i] += Decimal("0.01")
    else:
        prices = row_prices  # None where the user left a price blank

    with transaction.atomic():
        return [
            models.Item.objects.create(
                user_id=request.user.id,
                brand=brands[row.brand_id],
                style=styles[row.style_id],
                store=store,
                size=row.size,
                category=row.category,
                status=payload.status,
                price_bought=price,
            )
            for row, price in zip(payload.items, prices)
        ]


@router.post("/brands",  response=schemas.BrandOut, summary="Create brand",
             description="Creates a new brand in a user's inventory")
def create_brand(request, payload: schemas.BrandIn):
    user = get_object_or_404(User, id=request.user.id)
    brand = models.Brand.objects.create(
        user=user,
        brand=payload.brand
    )

    return brand


@router.get("/brands", response=List[schemas.BrandOut])
def list_brands(request):
    return models.Brand.objects.filter(user_id=request.user.id)


@router.post("/styles",  response=schemas.StyleOut, summary="Create style",
             description="Creates a new brand in a user's inventory")
def create_style(request, payload: schemas.StyleIn):
    user = get_object_or_404(User, id=request.user.id)
    style = models.Style.objects.create(
        user=user,
        style=payload.style
    )
    return style


@router.get("/styles", response=List[schemas.StyleOut])
def list_styles(request):
    return models.Style.objects.filter(user_id=request.user.id)


@router.get("/stores", response=List[schemas.StoreOut])
def list_stores(request):
    return models.Store.objects.filter(user_id=request.user.id)


@router.post("/stores",  response=schemas.StoreOut, summary="Create store",
             description="Creates a new store in a user's inventory")
def create_stores(request, payload: schemas.StoreIn):
    user = get_object_or_404(User, id=request.user.id)
    store = models.Store.objects.create(
        user=user,
        store=payload.store
    )
    return store


@router.get("/stats", response=schemas.StatsOut)
def inventory_stats(request, period: str = "month"):
    today = timezone.localdate()

    # Use the same calendar boundaries as the frontend charts.
    if period == "week":
        start_date = today - timedelta(days=today.weekday())
    elif period == "month":
        start_date = today.replace(day=1)
    elif period == "3months":
        month_index = today.year * 12 + today.month - 1 - 2
        start_date = type(today)(
            month_index // 12,
            month_index % 12 + 1,
            1,
        )
    elif period == "year":
        start_date = today.replace(month=1, day=1)
    elif period == "all":
        start_date = None
    else:
        period = "month"
        start_date = today.replace(day=1)

    # Items acquired during the selected period.
    items = models.Item.objects.filter(user_id=request.user.id)

    # Sales are measured by sold_at, not created_at.
    sales = items.filter(status="sold")

    if start_date is not None:
        items = items.filter(created_at__date__gte=start_date)
        sales = sales.filter(
            sold_at__date__gte=start_date,
            sold_at__date__lte=today,
        )

    # Keep sold items with usable prices for profit calculations.
    priced_sales = sales.filter(
        price_bought__isnull=False,
        price_sold__isnull=False,
    )

    total_invested = (
        items.aggregate(total=Sum("price_bought"))["total"] or 0
    )

    total_revenue = (
        sales.aggregate(total=Sum("price_sold"))["total"] or 0
    )

    profit_expr = ExpressionWrapper(
        F("price_sold") - F("price_bought"),
        output_field=DecimalField(max_digits=10, decimal_places=2),
    )

    # Realized profit is calculated only from items sold in this period.
    total_profit = (
        priced_sales.aggregate(total=Sum(profit_expr))["total"] or 0
    )

    total_count = items.count()
    items_sold = sales.count()

    # Cohort sell-through: of the items acquired in this period,
    # how many have sold so far?
    sold_from_acquired_items = items.filter(status="sold").count()

    sell_through_rate = (
        round(sold_from_acquired_items / total_count * 100, 1)
        if total_count
        else 0.0
    )

    avg_sell_time = sales.filter(
        sold_at__isnull=False
    ).annotate(
        sell_time=ExpressionWrapper(
            F("sold_at") - F("created_at"),
            output_field=DurationField(),
        )
    ).aggregate(avg=Avg("sell_time"))["avg"]

    avg_sell_days = (
        round(avg_sell_time.total_seconds() / 86400, 1)
        if avg_sell_time is not None
        else None
    )

    def best_by(field):
        result = (
            priced_sales
            .values(field)
            .annotate(
                avg_profit=Avg(profit_expr),
                total_sold=Count("id"),
            )
            .filter(total_sold__gte=2)
            .order_by("-avg_profit")
            .first()
        )
        return result

    best_brand = best_by("brand__brand")
    best_style = best_by("style__style")
    best_store = best_by("store__store")

    avg_profit_per_item = (
        priced_sales.aggregate(avg=Avg(profit_expr))["avg"] or 0
    )

    return {
        "total_invested": round(float(total_invested), 2),
        "total_revenue": round(float(total_revenue), 2),
        "total_profit": round(float(total_profit), 2),
        "items_sold": items_sold,
        "total_items": total_count,
        "sell_through_rate": sell_through_rate,
        "avg_sell_days": avg_sell_days,
        "avg_profit_per_item": round(float(avg_profit_per_item), 2),

        "best_brand": best_brand["brand__brand"] if best_brand else None,
        "best_brand_avg_profit": (
            round(float(best_brand["avg_profit"]), 2)
            if best_brand else None
        ),
        "best_brand_total_sold": (
            best_brand["total_sold"] if best_brand else None
        ),

        "best_style": best_style["style__style"] if best_style else None,
        "best_style_avg_profit": (
            round(float(best_style["avg_profit"]), 2)
            if best_style else None
        ),
        "best_style_total_sold": (
            best_style["total_sold"] if best_style else None
        ),

        "best_store": best_store["store__store"] if best_store else None,
        "best_store_avg_profit": (
            round(float(best_store["avg_profit"]), 2)
            if best_store else None
        ),
        "best_store_total_sold": (
            best_store["total_sold"] if best_store else None
        ),
    }
