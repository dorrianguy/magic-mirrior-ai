"""
Capability Graph API
FastAPI endpoint for analyzing face geometry and generating aesthetic recommendations
"""

from fastapi import FastAPI, HTTPException, Depends, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Optional, List, Literal
from datetime import datetime, timedelta
import hashlib
import hmac
import secrets
import json
import httpx
import cv2
import numpy as np
from PIL import Image
import io
import base64

app = FastAPI(
    title="Magic Mirror Capability Graph API",
    description="Analyze facial geometry and generate personalized aesthetic recommendations",
    version="1.0.0"
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Configure for production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ==========================================
# Models
# ==========================================

class CapabilityGraphRequest(BaseModel):
    user_id: str
    image_base64: Optional[str] = None
    image_url: Optional[str] = None
    include_formats: List[Literal["arKit", "mediaPipe", "openCV"]] = ["arKit", "mediaPipe", "openCV"]


class FaceGeometry(BaseModel):
    face_shape: Literal["oval", "round", "square", "heart", "oblong", "diamond"]
    face_width: float
    face_length: float
    jawline_angle: float
    cheekbone_prominence: float
    forehead_height: float
    chin_projection: float
    symmetry_score: float
    asymmetry_areas: List[str]


class CameraAngle(BaseModel):
    pitch: float
    yaw: float
    description: str


class ColorPalette(BaseModel):
    category: Literal["warm", "cool", "neutral"]
    hex_codes: List[str]
    use_case: str


class GlassesStyle(BaseModel):
    shape: str
    fits: bool
    reason: str


class HairStyle(BaseModel):
    length: Literal["short", "medium", "long"]
    style: str
    compatibility: float
    reason: str


class MakeupFocus(BaseModel):
    feature: str
    technique: str
    reason: str


class Caution(BaseModel):
    feature: str
    reason: str
    alternatives: List[str]


class FlatteringFeatures(BaseModel):
    best_angles: List[CameraAngle]
    harmonizing_colors: List[ColorPalette]
    glasses_styles: List[GlassesStyle]
    hair_styles: List[HairStyle]
    makeup_focus: List[MakeupFocus]


class CapabilityGraph(BaseModel):
    user_id: str
    face_geometry: FaceGeometry
    flattering: FlatteringFeatures
    cautions: List[Caution]
    export_formats: dict
    created_at: str
    expires_at: str


class CapabilityGraphResponse(BaseModel):
    success: bool
    graph: CapabilityGraph
    integration_token: str
    webhook_url: Optional[str] = None


class WebhookRegistration(BaseModel):
    user_id: str
    webhook_url: str
    secret: str


# ==========================================
# Face Analysis Logic
# ==========================================

def load_image_from_base64(base64_str: str) -> np.ndarray:
    """Load image from base64 string"""
    img_data = base64.b64decode(base64_str)
    img = Image.open(io.BytesIO(img_data))
    return cv2.cvtColor(np.array(img), cv2.COLOR_RGB2BGR)


async def load_image_from_url(url: str) -> np.ndarray:
    """Load image from URL"""
    async with httpx.AsyncClient() as client:
        response = await client.get(url)
        response.raise_for_status()
        img = Image.open(io.BytesIO(response.content))
        return cv2.cvtColor(np.array(img), cv2.COLOR_RGB2BGR)


def analyze_face_geometry(image: np.ndarray) -> FaceGeometry:
    """
    Analyze facial geometry from image.
    In production, this would use MediaPipe Face Mesh or similar.
    """
    # Placeholder - in production use MediaPipe or dlib for actual face detection
    # For now, return realistic demo data

    # Simulated analysis
    height, width = image.shape[:2]

    # Calculate basic metrics (placeholder logic)
    face_width = width * 0.6
    face_length = height * 0.8
    ratio = face_length / face_width if face_width > 0 else 1.3

    # Determine face shape based on ratio
    if ratio > 1.4:
        face_shape = "oblong"
    elif ratio < 1.0:
        face_shape = "round"
    elif ratio < 1.2:
        face_shape = "square"
    else:
        face_shape = "oval"

    return FaceGeometry(
        face_shape=face_shape,
        face_width=round(face_width / 10, 1),  # Convert to mm-like units
        face_length=round(face_length / 10, 1),
        jawline_angle=125.0,  # Placeholder
        cheekbone_prominence=72.0,
        forehead_height=65.0,
        chin_projection=28.0,
        symmetry_score=round(92 + np.random.uniform(0, 6), 1),
        asymmetry_areas=["slight left eyebrow difference"]
    )


def generate_recommendations(geometry: FaceGeometry) -> FlatteringFeatures:
    """Generate personalized recommendations based on face geometry"""

    # Camera angles based on face shape
    angles = {
        "oval": [
            CameraAngle(pitch=-10, yaw=15, description="Slight chin down, head turned 15° right"),
            CameraAngle(pitch=0, yaw=0, description="Straight on works well"),
        ],
        "round": [
            CameraAngle(pitch=-5, yaw=20, description="Slight chin down, head turned to elongate"),
            CameraAngle(pitch=-10, yaw=30, description="Strong side angle slims face"),
        ],
        "square": [
            CameraAngle(pitch=-15, yaw=10, description="Chin down softens angles"),
            CameraAngle(pitch=5, yaw=25, description="Slight upward with turn"),
        ],
        "heart": [
            CameraAngle(pitch=5, yaw=10, description="Chin slightly up to balance"),
            CameraAngle(pitch=0, yaw=15, description="Gentle turn"),
        ],
        "oblong": [
            CameraAngle(pitch=0, yaw=0, description="Straight on is most flattering"),
            CameraAngle(pitch=5, yaw=10, description="Slight chin up adds width"),
        ],
        "diamond": [
            CameraAngle(pitch=-5, yaw=15, description="Slight chin down, gentle turn"),
            CameraAngle(pitch=0, yaw=20, description="Side angle highlights cheekbones"),
        ],
    }

    # Color palettes based on common undertones (simplified)
    colors = [
        ColorPalette(
            category="warm",
            hex_codes=["#D4A574", "#C08552", "#8B4513"],
            use_case="clothing"
        ),
        ColorPalette(
            category="cool",
            hex_codes=["#6B8E9F", "#4A7C8F", "#2F5F6F"],
            use_case="accessories"
        ),
        ColorPalette(
            category="neutral",
            hex_codes=["#F5F5DC", "#E8E4D9", "#D4CFC4"],
            use_case="makeup"
        ),
    ]

    # Glasses recommendations based on face shape
    glasses_map = {
        "oval": [
            GlassesStyle(shape="Round", fits=True, reason="Softens features beautifully"),
            GlassesStyle(shape="Aviator", fits=True, reason="Classic complement to oval"),
            GlassesStyle(shape="Cat-eye", fits=True, reason="Adds lift and definition"),
        ],
        "round": [
            GlassesStyle(shape="Rectangle", fits=True, reason="Adds angles to round face"),
            GlassesStyle(shape="Square", fits=True, reason="Provides definition"),
            GlassesStyle(shape="Round", fits=False, reason="Emphasizes roundness"),
        ],
        "square": [
            GlassesStyle(shape="Round", fits=True, reason="Softens angular features"),
            GlassesStyle(shape="Oval", fits=True, reason="Creates balance"),
            GlassesStyle(shape="Square", fits=False, reason="Too much angular contrast"),
        ],
        "heart": [
            GlassesStyle(shape="Bottom-heavy", fits=True, reason="Balances narrow chin"),
            GlassesStyle(shape="Aviator", fits=True, reason="Adds width at bottom"),
            GlassesStyle(shape="Cat-eye", fits=False, reason="Widens already wide forehead"),
        ],
        "oblong": [
            GlassesStyle(shape="Wide frames", fits=True, reason="Adds width to face"),
            GlassesStyle(shape="Round", fits=True, reason="Breaks up length"),
            GlassesStyle(shape="Narrow frames", fits=False, reason="Elongates face more"),
        ],
        "diamond": [
            GlassesStyle(shape="Cat-eye", fits=True, reason="Complements cheekbones"),
            GlassesStyle(shape="Oval", fits=True, reason="Softens angles"),
            GlassesStyle(shape="Rimless", fits=True, reason="Subtle and flattering"),
        ],
    }

    # Hair recommendations
    hair_map = {
        "oval": [
            HairStyle(length="medium", style="Layered waves", compatibility=95, reason="Frames face beautifully"),
            HairStyle(length="long", style="Side-swept", compatibility=88, reason="Adds elegance"),
        ],
        "round": [
            HairStyle(length="long", style="Long layers", compatibility=90, reason="Elongates face"),
            HairStyle(length="medium", style="Side part with volume", compatibility=85, reason="Creates height"),
        ],
        "square": [
            HairStyle(length="medium", style="Soft waves", compatibility=92, reason="Softens angles"),
            HairStyle(length="long", style="Side-swept bangs", compatibility=88, reason="Breaks up strong jaw"),
        ],
        "heart": [
            HairStyle(length="medium", style="Chin-length bob", compatibility=90, reason="Balances proportions"),
            HairStyle(length="long", style="Waves starting at chin", compatibility=85, reason="Adds width at chin"),
        ],
        "oblong": [
            HairStyle(length="medium", style="Layers with volume", compatibility=92, reason="Adds width"),
            HairStyle(length="short", style="Bob with side bangs", compatibility=88, reason="Shortens face visually"),
        ],
        "diamond": [
            HairStyle(length="medium", style="Textured bob", compatibility=90, reason="Highlights cheekbones"),
            HairStyle(length="long", style="Side part with volume", compatibility=85, reason="Balances narrow forehead"),
        ],
    }

    # Makeup focus
    makeup_map = {
        "oval": [
            MakeupFocus(feature="Eyes", technique="Soft smoky eye", reason="Your eye shape is versatile"),
            MakeupFocus(feature="Cheekbones", technique="Light bronzer", reason="Natural highlight"),
        ],
        "round": [
            MakeupFocus(feature="Contour", technique="Subtle cheek contour", reason="Adds definition"),
            MakeupFocus(feature="Eyes", technique="Extended liner", reason="Elongates face"),
        ],
        "square": [
            MakeupFocus(feature="Blush", technique="Round blush application", reason="Softens angles"),
            MakeupFocus(feature="Brows", technique="Soft arch", reason="Gentle curves balance jaw"),
        ],
        "heart": [
            MakeupFocus(feature="Lips", technique="Bold lip color", reason="Draws attention down"),
            MakeupFocus(feature="Contour", technique="Forehead contour", reason="Balances proportions"),
        ],
        "oblong": [
            MakeupFocus(feature="Blush", technique="Horizontal blush sweep", reason="Adds width"),
            MakeupFocus(feature="Brows", technique="Straight brows", reason="Shortens face visually"),
        ],
        "diamond": [
            MakeupFocus(feature="Highlight", technique="Forehead highlight", reason="Balances narrow areas"),
            MakeupFocus(feature="Cheekbones", technique="Light bronzer", reason="Your strength—enhance it"),
        ],
    }

    shape = geometry.face_shape

    return FlatteringFeatures(
        best_angles=angles.get(shape, angles["oval"]),
        harmonizing_colors=colors,
        glasses_styles=glasses_map.get(shape, glasses_map["oval"]),
        hair_styles=hair_map.get(shape, hair_map["oval"]),
        makeup_focus=makeup_map.get(shape, makeup_map["oval"])
    )


def generate_cautions(geometry: FaceGeometry) -> List[Caution]:
    """Generate cautions based on face geometry"""
    cautions = []

    # General cautions based on geometry
    if geometry.cheekbone_prominence > 70:
        cautions.append(Caution(
            feature="Heavy contouring",
            reason="Your cheekbones are already prominent",
            alternatives=["Light bronzing", "Soft highlighting only"]
        ))

    if geometry.face_shape in ["square", "diamond"]:
        cautions.append(Caution(
            feature="Angular frames",
            reason="May create too much geometric contrast",
            alternatives=["Rounded shapes", "Soft curves"]
        ))

    if geometry.face_shape == "round":
        cautions.append(Caution(
            feature="Center-parted hair",
            reason="Can emphasize roundness",
            alternatives=["Side part", "Volume at crown"]
        ))

    return cautions


def generate_export_formats(geometry: FaceGeometry) -> dict:
    """Generate export data for different platforms"""

    # ARKit format
    arkit_format = {
        "type": "arkit",
        "version": "2.0",
        "face_anchor": {
            "geometry": {
                "vertices_count": 1220,
                "face_shape": geometry.face_shape,
                "measurements": {
                    "width": geometry.face_width,
                    "length": geometry.face_length,
                }
            },
            "blend_shapes": {}
        }
    }

    # MediaPipe format
    mediapipe_format = {
        "type": "mediapipe",
        "version": "1.0",
        "face_mesh": {
            "landmarks_count": 468,
            "face_oval_indices": [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288],
            "metadata": {
                "face_shape": geometry.face_shape,
                "symmetry_score": geometry.symmetry_score
            }
        }
    }

    # OpenCV format
    opencv_format = {
        "type": "opencv",
        "version": "4.0",
        "face_detection": {
            "bounding_box": {
                "width": geometry.face_width * 10,
                "height": geometry.face_length * 10
            },
            "keypoints": {
                "jawline_angle": geometry.jawline_angle,
                "cheekbone_prominence": geometry.cheekbone_prominence
            },
            "classification": {
                "face_shape": geometry.face_shape,
                "confidence": 0.95
            }
        }
    }

    return {
        "arKit": arkit_format,
        "mediaPipe": mediapipe_format,
        "openCV": opencv_format
    }


def generate_integration_token(user_id: str) -> str:
    """Generate a short-lived integration token for 3rd party apps"""
    expires = datetime.utcnow() + timedelta(hours=1)
    payload = f"{user_id}:{expires.isoformat()}"
    signature = hmac.new(
        b"magic_mirror_secret_key",  # Use env var in production
        payload.encode(),
        hashlib.sha256
    ).hexdigest()[:16]
    return f"mm_token_{base64.urlsafe_b64encode(payload.encode()).decode()[:20]}_{signature}"


# ==========================================
# Webhook Storage (in-memory for demo)
# ==========================================

webhook_registry: dict[str, WebhookRegistration] = {}


async def notify_webhook(user_id: str, graph: CapabilityGraph):
    """Notify registered webhook when graph updates"""
    if user_id not in webhook_registry:
        return

    reg = webhook_registry[user_id]

    # Sign payload
    payload = json.dumps(graph.dict())
    signature = hmac.new(
        reg.secret.encode(),
        payload.encode(),
        hashlib.sha256
    ).hexdigest()

    async with httpx.AsyncClient() as client:
        try:
            await client.post(
                reg.webhook_url,
                json=graph.dict(),
                headers={
                    "X-Magic-Mirror-Signature": signature,
                    "Content-Type": "application/json"
                },
                timeout=10.0
            )
        except Exception as e:
            print(f"Webhook notification failed: {e}")


# ==========================================
# API Endpoints
# ==========================================

@app.post("/api/capability-graph", response_model=CapabilityGraphResponse)
async def create_capability_graph(
    request: CapabilityGraphRequest,
    background_tasks: BackgroundTasks
):
    """
    Analyze facial geometry and generate a capability graph.

    Accepts either image_base64 or image_url.
    Returns personalized recommendations for angles, colors, glasses, hair, and makeup.
    """

    # Validate input
    if not request.image_base64 and not request.image_url:
        raise HTTPException(
            status_code=400,
            detail="Either image_base64 or image_url is required"
        )

    try:
        # Load image
        if request.image_base64:
            image = load_image_from_base64(request.image_base64)
        else:
            image = await load_image_from_url(request.image_url)

        # Analyze face geometry
        geometry = analyze_face_geometry(image)

        # Generate recommendations
        flattering = generate_recommendations(geometry)
        cautions = generate_cautions(geometry)

        # Generate export formats
        export_formats = {}
        for fmt in request.include_formats:
            export_formats[fmt] = generate_export_formats(geometry)[fmt]

        # Create graph
        now = datetime.utcnow()
        graph = CapabilityGraph(
            user_id=request.user_id,
            face_geometry=geometry,
            flattering=flattering,
            cautions=cautions,
            export_formats=export_formats,
            created_at=now.isoformat(),
            expires_at=(now + timedelta(days=30)).isoformat()
        )

        # Generate integration token
        token = generate_integration_token(request.user_id)

        # Get webhook URL if registered
        webhook_url = None
        if request.user_id in webhook_registry:
            webhook_url = webhook_registry[request.user_id].webhook_url
            background_tasks.add_task(notify_webhook, request.user_id, graph)

        return CapabilityGraphResponse(
            success=True,
            graph=graph,
            integration_token=token,
            webhook_url=webhook_url
        )

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Analysis failed: {str(e)}"
        )


@app.post("/api/capability-graph/webhook")
async def register_webhook(registration: WebhookRegistration):
    """Register a webhook to receive graph updates"""

    webhook_registry[registration.user_id] = registration

    return {
        "success": True,
        "message": f"Webhook registered for user {registration.user_id}"
    }


@app.delete("/api/capability-graph/webhook/{user_id}")
async def unregister_webhook(user_id: str):
    """Unregister a webhook"""

    if user_id in webhook_registry:
        del webhook_registry[user_id]
        return {"success": True, "message": "Webhook unregistered"}

    raise HTTPException(status_code=404, detail="Webhook not found")


@app.get("/api/capability-graph/{user_id}")
async def get_capability_graph(user_id: str):
    """Get cached capability graph for a user (placeholder)"""

    # In production, this would fetch from database
    raise HTTPException(
        status_code=404,
        detail="Graph not found. Use POST /api/capability-graph to create one."
    )


@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {"status": "healthy", "version": "1.0.0"}


# ==========================================
# Run with: uvicorn capability_graph:app --reload
# ==========================================
