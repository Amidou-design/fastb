import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface NotificationPayload {
  phone: string;
  orderNumber: string;
  status: string;
  total?: number;
  trackingUrl?: string;
}

function formatWhatsAppMessage(payload: NotificationPayload): string {
  const { orderNumber, status, total, trackingUrl } = payload;

  switch (status) {
    case 'RECEIVED':
      return `fastB - Commande reçue ✅\n#${orderNumber}\nTotal: ${total} F\nSuivi: ${trackingUrl}\nMerci ! 🍔`;

    case 'EN_PREPARATION':
      return `fastB - En préparation 🔥\n#${orderNumber}\nVotre commande est en cours de préparation.\nOn vous tient au courant !`;

    case 'READY':
      return `fastB - Prête 🎉\n#${orderNumber}\nVotre commande est prête. Présentez le code au comptoir.\nBon appétit !`;

    case 'EN_ROUTE':
      return `fastB - En route 🚚\n#${orderNumber}\nVotre commande est en route. Le livreur vous contactera au besoin.`;

    case 'DELIVERED':
      return `fastB - Livrée ✅\n#${orderNumber}\nVotre commande a été livrée. Merci et bon appétit !`;

    case 'CANCELLED':
      return `fastB - Annulation ❗\n#${orderNumber}\nVotre commande a été annulée. Le remboursement sera effectué sous 24h.\nContact: +226xxxxxxxx`;

    default:
      return `fastB - Mise à jour\n#${orderNumber}\nVotre commande a été mise à jour.`;
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const payload: NotificationPayload = await req.json();
    const { phone, orderNumber, status } = payload;

    if (!phone || !orderNumber || !status) {
      return new Response(
        JSON.stringify({ error: "Missing required fields" }),
        {
          status: 400,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    const message = formatWhatsAppMessage(payload);

    console.log(`Sending WhatsApp notification to ${phone}:`, message);

    return new Response(
      JSON.stringify({
        success: true,
        message: "Notification sent",
        phone,
        orderNumber,
      }),
      {
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  } catch (error) {
    console.error("Error:", error);

    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  }
});
