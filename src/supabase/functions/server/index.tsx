import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { initializeDatabase } from "./database.tsx";
import { seedKeywords, businessCategories } from "./seed-data.tsx";
import * as kv from "./kv_store.tsx";

const app = new Hono();

// Create Supabase client
const supabase = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
);

// Enable logger
app.use('*', logger(console.log));

// Enable CORS for all routes
app.use(
  "/*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
  }),
);

// Health check
app.get("/make-server-dc7dce20/health", (c) => {
  return c.json({ status: "ok" });
});

// Initialize database
app.post("/make-server-dc7dce20/init-db", async (c) => {
  try {
    const result = await initializeDatabase();
    return c.json(result);
  } catch (error) {
    console.error('Database initialization failed:', error);
    return c.json({ 
      error: `Database initialization failed: ${error}`,
      success: false
    }, 500);
  }
});

// Reload schema cache (useful after manual database changes)
app.post("/make-server-dc7dce20/reload-schema", async (c) => {
  try {
    const dbUrl = Deno.env.get('SUPABASE_DB_URL');
    if (!dbUrl) {
      return c.json({
        success: false,
        message: 'SUPABASE_DB_URL not found'
      }, 500);
    }

    const { Client } = await import('https://deno.land/x/postgres@v0.17.0/mod.ts');
    const client = new Client(dbUrl);
    await client.connect();
    
    try {
      console.log('Reloading PostgREST schema cache...');
      await client.queryArray(`NOTIFY pgrst, 'reload schema';`);
      await client.end();
      
      console.log('Schema cache reloaded successfully');
      return c.json({ 
        success: true, 
        message: 'Schema cache reloaded successfully' 
      });
    } catch (error) {
      await client.end();
      console.error('Schema reload error:', error);
      return c.json({ 
        success: false, 
        message: `Failed to reload schema: ${error.message}` 
      }, 500);
    }
  } catch (error) {
    console.error('Database connection error:', error);
    return c.json({ 
      success: false, 
      message: `Database connection failed: ${error}` 
    }, 500);
  }
});

// Seed database with keywords
app.post("/make-server-dc7dce20/seed-keywords", async (c) => {
  try {
    console.log('=== SEEDING KEYWORDS START ===');
    console.log('Total keywords to seed:', seedKeywords.length);
    
    let successCount = 0;
    let skipCount = 0;
    const errors: string[] = [];

    for (const keywordData of seedKeywords) {
      try {
        // Check if keyword already exists
        const { data: existing } = await supabase
          .from('global_keywords')
          .select('id')
          .eq('keyword', keywordData.keyword)
          .single();

        if (existing) {
          skipCount++;
          continue;
        }

        // Insert keyword
        const { error } = await supabase
          .from('global_keywords')
          .insert({
            keyword: keywordData.keyword,
            category: keywordData.category,
            search_volume: keywordData.search_volume,
            competition: keywordData.competition,
            cpc: keywordData.cpc,
          });

        if (error) {
          throw new Error(error.message);
        }

        successCount++;
      } catch (error) {
        console.error('Failed to seed keyword:', keywordData.keyword, error);
        errors.push(`${keywordData.keyword}: ${error.message}`);
      }
    }

    console.log('=== SEEDING KEYWORDS END ===');
    console.log('Success:', successCount, 'Skipped:', skipCount, 'Errors:', errors.length);

    return c.json({
      success: true,
      message: `Seeded ${successCount} keywords (${skipCount} already existed)`,
      details: { successCount, skipCount, errors },
    });
  } catch (error) {
    console.error('Seed keywords error:', error);
    return c.json({ 
      success: false, 
      message: `Failed to seed keywords: ${error.message}` 
    }, 500);
  }
});

// Get business categories
app.get("/make-server-dc7dce20/categories", (c) => {
  return c.json({ categories: businessCategories });
});

// ============ GLOBAL KEYWORDS ROUTES ============

app.get("/make-server-dc7dce20/global-keywords", async (c) => {
  try {
    const { data, error } = await supabase
      .from('global_keywords')
      .select('*')
      .order('keyword', { ascending: true });

    if (error) {
      return c.json({ error: error.message }, 500);
    }

    return c.json({ keywords: data || [] });
  } catch (error) {
    return c.json({ error: `Unexpected error: ${error}` }, 500);
  }
});

app.post("/make-server-dc7dce20/global-keywords", async (c) => {
  try {
    const body = await c.req.json();
    const { keyword, category, searchVolume, competition, cpc } = body;

    if (!keyword) {
      return c.json({ error: "Keyword is required" }, 400);
    }

    const { data, error } = await supabase
      .from('global_keywords')
      .insert({
        keyword,
        category: category || null,
        search_volume: searchVolume || 0,
        competition: competition || 'medium',
        cpc: cpc || 0,
      })
      .select()
      .single();

    if (error) {
      return c.json({ error: error.message }, 500);
    }

    return c.json({ keyword: data });
  } catch (error) {
    return c.json({ error: `Unexpected error: ${error}` }, 500);
  }
});

app.delete("/make-server-dc7dce20/global-keywords/:id", async (c) => {
  try {
    const id = c.req.param('id');

    const { error } = await supabase
      .from('global_keywords')
      .delete()
      .eq('id', id);

    if (error) {
      return c.json({ error: error.message }, 500);
    }

    return c.json({ message: "Keyword deleted successfully" });
  } catch (error) {
    return c.json({ error: `Unexpected error: ${error}` }, 500);
  }
});

app.put("/make-server-dc7dce20/global-keywords/:id", async (c) => {
  try {
    const id = c.req.param('id');
    const body = await c.req.json();
    const { keyword, category, searchVolume, competition, cpc } = body;

    const updates: any = {};
    if (keyword !== undefined) updates.keyword = keyword;
    if (category !== undefined) updates.category = category;
    if (searchVolume !== undefined) updates.search_volume = searchVolume;
    if (competition !== undefined) updates.competition = competition;
    if (cpc !== undefined) updates.cpc = cpc;

    const { data, error } = await supabase
      .from('global_keywords')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      return c.json({ error: error.message }, 500);
    }

    return c.json({ keyword: data, message: "Keyword updated successfully" });
  } catch (error) {
    return c.json({ error: `Unexpected error: ${error}` }, 500);
  }
});

// ============ CLIENTS ROUTES ============

app.get("/make-server-dc7dce20/clients", async (c) => {
  try {
    const { data, error } = await supabase
      .from('clients')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      return c.json({ error: error.message }, 500);
    }

    // Calculate avg_rank for each client
    const clientsWithRank = await Promise.all(
      (data || []).map(async (client) => {
        const { data: keywords } = await supabase
          .from('client_keywords')
          .select('current_rank')
          .eq('client_id', client.id);

        let avg_rank = null;
        if (keywords && keywords.length > 0) {
          const sum = keywords.reduce((acc, kw) => acc + kw.current_rank, 0);
          avg_rank = Math.round(sum / keywords.length);
        }

        return { ...client, avg_rank };
      })
    );

    return c.json({ clients: clientsWithRank });
  } catch (error) {
    return c.json({ error: `Unexpected error: ${error}` }, 500);
  }
});

app.get("/make-server-dc7dce20/clients/:id", async (c) => {
  try {
    const id = c.req.param('id');

    // Get client
    const { data: client, error: clientError } = await supabase
      .from('clients')
      .select('*')
      .eq('id', id)
      .single();

    if (clientError) {
      return c.json({ error: clientError.message }, 500);
    }

    // Get client keywords with global keyword details
    const { data: keywords, error: keywordsError } = await supabase
      .from('client_keywords')
      .select('*, global_keywords(*)')
      .eq('client_id', id);

    if (keywordsError) {
      return c.json({ error: keywordsError.message }, 500);
    }

    // Get competitors with their keywords
    const { data: competitors, error: competitorsError } = await supabase
      .from('competitors')
      .select('*, competitor_keywords(*, global_keywords(*))')
      .eq('client_id', id);

    if (competitorsError) {
      return c.json({ error: competitorsError.message }, 500);
    }

    return c.json({
      client,
      keywords: keywords || [],
      competitors: competitors || [],
    });
  } catch (error) {
    return c.json({ error: `Unexpected error: ${error}` }, 500);
  }
});

app.post("/make-server-dc7dce20/clients", async (c) => {
  try {
    const body = await c.req.json();
    const { businessName, websiteUrl, area, location, category, phoneNumber, keywordIds } = body;

    console.log('=== CREATE CLIENT REQUEST ===');
    console.log('Received data:', { businessName, websiteUrl, area, location, category, phoneNumber, keywordIds });

    if (!businessName || !area || !location || !category) {
      console.error('Missing required fields:', { businessName, area, location, category });
      return c.json({ error: "Missing required fields: businessName, area, location, and category are required" }, 400);
    }

    // Insert client
    const { data: client, error: clientError } = await supabase
      .from('clients')
      .insert({
        business_name: businessName,
        website_url: websiteUrl || null,
        area,
        location,
        category,
        phone_number: phoneNumber || null,
        gbp_score: 0,
        damage_score: 0,
      })
      .select()
      .single();

    if (clientError) {
      console.error('Database error creating client:', clientError);
      return c.json({ error: `Failed to create client: ${clientError.message}` }, 500);
    }

    console.log('Client created successfully:', client.id);

    // Add keywords if provided
    if (keywordIds && Array.isArray(keywordIds) && keywordIds.length > 0) {
      console.log('Adding keywords to client:', keywordIds.length);
      
      const clientKeywords = keywordIds.map((keywordId: string) => ({
        client_id: client.id,
        keyword_id: keywordId,
        current_rank: 20, // Default rank
        target_rank: 1,
        search_volume: 0,
      }));

      const { error: keywordsError } = await supabase
        .from('client_keywords')
        .insert(clientKeywords);

      if (keywordsError) {
        console.error('Error adding client keywords:', keywordsError);
        // Don't fail the whole request if keywords fail
      } else {
        console.log('Keywords added successfully');
      }
    }

    console.log('=== CLIENT CREATED SUCCESSFULLY ===');
    return c.json({ client });
  } catch (error) {
    console.error('Unexpected error creating client:', error);
    return c.json({ error: `Unexpected error: ${error.message || error}` }, 500);
  }
});

app.put("/make-server-dc7dce20/clients/:id", async (c) => {
  try {
    const id = c.req.param('id');
    const body = await c.req.json();
    const { businessName, area, location, category, phoneNumber, gbpScore, damageScore } = body;

    const updates: any = {};
    if (businessName !== undefined) updates.business_name = businessName;
    if (area !== undefined) updates.area = area;
    if (location !== undefined) updates.location = location;
    if (category !== undefined) updates.category = category;
    if (phoneNumber !== undefined) updates.phone_number = phoneNumber;
    if (gbpScore !== undefined) updates.gbp_score = gbpScore;
    if (damageScore !== undefined) updates.damage_score = damageScore;

    const { error } = await supabase
      .from('clients')
      .update(updates)
      .eq('id', id);

    if (error) {
      return c.json({ error: error.message }, 500);
    }

    return c.json({ message: "Client updated successfully" });
  } catch (error) {
    return c.json({ error: `Unexpected error: ${error}` }, 500);
  }
});

app.delete("/make-server-dc7dce20/clients/:id", async (c) => {
  try {
    const id = c.req.param('id');

    const { error } = await supabase
      .from('clients')
      .delete()
      .eq('id', id);

    if (error) {
      return c.json({ error: error.message }, 500);
    }

    return c.json({ message: "Client deleted successfully" });
  } catch (error) {
    return c.json({ error: `Unexpected error: ${error}` }, 500);
  }
});

// ============ COMPETITORS ROUTES ============

app.get("/make-server-dc7dce20/competitors", async (c) => {
  try {
    const { data, error } = await supabase
      .from('competitors')
      .select('*, competitor_keywords(*, global_keywords(*))')
      .order('created_at', { ascending: false });

    if (error) {
      return c.json({ error: error.message }, 500);
    }

    return c.json({ competitors: data || [] });
  } catch (error) {
    return c.json({ error: `Unexpected error: ${error}` }, 500);
  }
});

app.post("/make-server-dc7dce20/bulk-import/competitors", async (c) => {
  try {
    const body = await c.req.json();
    const competitors = body.competitors || [];
    
    console.log('=== BULK IMPORT COMPETITORS START ===');
    console.log('Received competitors count:', competitors.length);
    
    let successCount = 0;
    let errorCount = 0;
    const errors: string[] = [];

    // Get all global keywords to match by keyword name
    const { data: globalKeywords, error: keywordsError } = await supabase
      .from('global_keywords')
      .select('id, keyword');

    if (keywordsError) {
      console.error('Error fetching global keywords:', keywordsError);
    }

    for (const competitorData of competitors) {
      try {
        // Insert competitor
        const { data: newCompetitor, error: insertError } = await supabase
          .from('competitors')
          .insert({
            competitor_name: competitorData.competitor_name,
            area: competitorData.area,
            category: competitorData.category || null,
            client_id: null,
          })
          .select()
          .single();

        if (insertError) {
          throw new Error(insertError.message);
        }

        // Handle keyword assignment
        if (competitorData.keywords && globalKeywords) {
          const keywordNames = competitorData.keywords
            .split(',')
            .map((k: string) => k.trim())
            .filter((k: string) => k.length > 0);

          const keywordIds: string[] = [];
          for (const keywordName of keywordNames) {
            const keyword = globalKeywords.find((gk: any) => 
              gk.keyword.toLowerCase() === keywordName.toLowerCase()
            );
            if (keyword) {
              keywordIds.push(keyword.id);
            }
          }

          // Insert competitor_keywords relationships
          if (keywordIds.length > 0) {
            const competitorKeywords = keywordIds.map(keywordId => ({
              competitor_id: newCompetitor.id,
              keyword_id: keywordId,
            }));

            const { error: ckError } = await supabase
              .from('competitor_keywords')
              .insert(competitorKeywords);

            if (ckError) {
              console.error('Error inserting competitor keywords:', ckError);
            }
          }
        }

        console.log('Successfully saved competitor:', competitorData.competitor_name);
        successCount++;
      } catch (error) {
        console.error('Failed to import competitor:', competitorData.competitor_name, error);
        errorCount++;
        errors.push(`${competitorData.competitor_name}: ${error.message}`);
      }
    }

    console.log('=== BULK IMPORT COMPETITORS END ===');
    console.log('Success:', successCount, 'Failed:', errorCount);

    return c.json({
      success: errorCount === 0,
      message: `Imported ${successCount} competitors successfully${errorCount > 0 ? `, ${errorCount} failed` : ''}`,
      details: { successCount, errorCount, errors },
    });
  } catch (error) {
    console.error('Bulk import competitors error:', error);
    return c.json({ 
      success: false, 
      message: `Failed to bulk import competitors: ${error.message}` 
    }, 500);
  }
});

app.delete("/make-server-dc7dce20/competitors/:id", async (c) => {
  try {
    const id = c.req.param('id');

    const { error } = await supabase
      .from('competitors')
      .delete()
      .eq('id', id);

    if (error) {
      return c.json({ error: error.message }, 500);
    }

    return c.json({ message: "Competitor deleted successfully" });
  } catch (error) {
    return c.json({ error: `Unexpected error: ${error}` }, 500);
  }
});

app.put("/make-server-dc7dce20/competitors/:id", async (c) => {
  try {
    const id = c.req.param('id');
    const body = await c.req.json();
    const { competitorName, area, category, keywordIds } = body;

    const updates: any = {};
    if (competitorName !== undefined) updates.competitor_name = competitorName;
    if (area !== undefined) updates.area = area;
    if (category !== undefined) updates.category = category;

    const { error } = await supabase
      .from('competitors')
      .update(updates)
      .eq('id', id);

    if (error) {
      return c.json({ error: error.message }, 500);
    }

    // Update keywords if provided
    if (keywordIds !== undefined && Array.isArray(keywordIds)) {
      // Delete existing keywords
      await supabase
        .from('competitor_keywords')
        .delete()
        .eq('competitor_id', id);

      // Add new keywords
      if (keywordIds.length > 0) {
        const competitorKeywords = keywordIds.map((keywordId: string) => ({
          competitor_id: id,
          keyword_id: keywordId,
          rank: Math.floor(Math.random() * 20) + 1,
        }));

        const { error: keywordsError } = await supabase
          .from('competitor_keywords')
          .insert(competitorKeywords);

        if (keywordsError) {
          console.error('Error updating competitor keywords:', keywordsError);
          return c.json({ error: `Updated competitor but failed to update keywords: ${keywordsError.message}` }, 500);
        }
      }
    }

    return c.json({ message: "Competitor updated successfully" });
  } catch (error) {
    return c.json({ error: `Unexpected error: ${error}` }, 500);
  }
});

// ============ SOCIAL MEDIA STATS ROUTES ============

app.get("/make-server-dc7dce20/social-stats/:clientId", async (c) => {
  try {
    const clientId = c.req.param('clientId');

    const { data, error } = await supabase
      .from('social_media_stats')
      .select('*')
      .eq('client_id', clientId)
      .order('date', { ascending: false });

    if (error) {
      return c.json({ error: error.message }, 500);
    }

    return c.json({ stats: data || [] });
  } catch (error) {
    return c.json({ error: `Unexpected error: ${error}` }, 500);
  }
});

app.post("/make-server-dc7dce20/social-stats", async (c) => {
  try {
    const body = await c.req.json();
    const { clientId, platform, followers, engagementRate, likes, reach, impressions, date } = body;

    if (!clientId || !platform) {
      return c.json({ error: "Missing required fields" }, 400);
    }

    const { data, error } = await supabase
      .from('social_media_stats')
      .insert({
        client_id: clientId,
        platform,
        followers: followers || 0,
        engagement_rate: engagementRate || 0,
        likes: likes || 0,
        reach: reach || 0,
        impressions: impressions || 0,
        date: date || new Date().toISOString().split('T')[0],
      })
      .select()
      .single();

    if (error) {
      return c.json({ error: error.message }, 500);
    }

    return c.json({ stat: data });
  } catch (error) {
    return c.json({ error: `Unexpected error: ${error}` }, 500);
  }
});

// ============ BULK IMPORT ENDPOINTS ============

// Bulk import clients
app.post("/make-server-dc7dce20/bulk-import/clients", async (c) => {
  try {
    const body = await c.req.json();
    const clients = body.clients || [];
    
    console.log('=== BULK IMPORT CLIENTS START ===');
    console.log('Received clients count:', clients.length);
    console.log('First client data:', clients[0]);
    
    let successCount = 0;
    let errorCount = 0;
    const errors: string[] = [];

    for (const clientData of clients) {
      try {
        const clientRecord = {
          business_name: clientData.business_name,
          area: clientData.area,
          location: clientData.area, // Using area as location for compatibility
          category: clientData.category,
          phone_number: clientData.contact_phone || null,
          gbp_score: clientData.gbp_score || 0,
          damage_score: 0,
        };

        console.log('Attempting to save client:', clientRecord.business_name);
        
        const { data, error } = await supabase
          .from('clients')
          .insert(clientRecord)
          .select()
          .single();

        if (error) {
          throw new Error(error.message);
        }

        console.log('Successfully saved client:', clientRecord.business_name);
        successCount++;
      } catch (error) {
        console.error('Failed to import client:', clientData.business_name, error);
        errorCount++;
        errors.push(`${clientData.business_name}: ${error.message}`);
      }
    }

    console.log('=== BULK IMPORT CLIENTS END ===');
    console.log('Success:', successCount, 'Failed:', errorCount);

    return c.json({
      success: errorCount === 0,
      message: `Imported ${successCount} clients successfully${errorCount > 0 ? `, ${errorCount} failed` : ''}`,
      details: { successCount, errorCount, errors },
    });
  } catch (error) {
    console.error('Bulk import clients error:', error);
    return c.json({ 
      success: false, 
      message: `Failed to bulk import clients: ${error.message}` 
    }, 500);
  }
});

// Bulk import keywords (client keywords)
app.post("/make-server-dc7dce20/bulk-import/keywords", async (c) => {
  try {
    const body = await c.req.json();
    const keywords = body.keywords || [];
    
    console.log('=== BULK IMPORT KEYWORDS START ===');
    console.log('Received keywords count:', keywords.length);
    
    let successCount = 0;
    let errorCount = 0;
    const errors: string[] = [];

    // Get all clients from database to match by business name
    const { data: clients, error: clientsError } = await supabase
      .from('clients')
      .select('id, business_name');

    if (clientsError) {
      console.error('Error fetching clients:', clientsError);
      return c.json({ 
        success: false, 
        message: `Failed to fetch clients: ${clientsError.message}` 
      }, 500);
    }

    console.log('Found', clients.length, 'clients in database');

    for (const keywordData of keywords) {
      try {
        // Find client by business name
        const client = clients.find((c: any) => 
          c.business_name.toLowerCase() === keywordData.client_business_name.toLowerCase()
        );

        if (!client) {
          errorCount++;
          errors.push(`Client not found: ${keywordData.client_business_name}`);
          console.error('Client not found:', keywordData.client_business_name);
          continue;
        }

        // First, create or find the global keyword
        const { data: existingKeyword } = await supabase
          .from('global_keywords')
          .select('id')
          .eq('keyword', keywordData.keyword)
          .single();

        let globalKeywordId;

        if (existingKeyword) {
          globalKeywordId = existingKeyword.id;
        } else {
          // Create new global keyword
          const { data: newKeyword, error: keywordError } = await supabase
            .from('global_keywords')
            .insert({
              keyword: keywordData.keyword,
              category: keywordData.category || null,
              search_volume: keywordData.search_volume || 0,
              competition: keywordData.difficulty || 'medium',
              cpc: 0,
            })
            .select()
            .single();

          if (keywordError) {
            throw new Error(`Failed to create global keyword: ${keywordError.message}`);
          }

          globalKeywordId = newKeyword.id;
        }

        // Now create client keyword link
        const { error: clientKeywordError } = await supabase
          .from('client_keywords')
          .insert({
            client_id: client.id,
            keyword_id: globalKeywordId,
            current_rank: keywordData.current_rank || 20,
            target_rank: keywordData.target_rank || 1,
            search_volume: keywordData.search_volume || 0,
          });

        if (clientKeywordError) {
          // Check if this is a duplicate key error
          if (clientKeywordError.code === '23505') {
            console.log('Keyword already assigned to client, skipping:', keywordData.keyword, 'for client:', client.business_name);
            successCount++;
          } else {
            throw new Error(clientKeywordError.message);
          }
        } else {
          console.log('Successfully saved keyword:', keywordData.keyword, 'for client:', client.business_name);
          successCount++;
        }
      } catch (error) {
        console.error('Failed to import keyword:', keywordData.keyword, error);
        errorCount++;
        errors.push(`${keywordData.keyword}: ${error.message}`);
      }
    }

    console.log('=== BULK IMPORT KEYWORDS END ===');
    console.log('Success:', successCount, 'Failed:', errorCount);

    return c.json({
      success: errorCount === 0,
      message: `Imported ${successCount} keywords successfully${errorCount > 0 ? `, ${errorCount} failed` : ''}`,
      details: { successCount, errorCount, errors },
    });
  } catch (error) {
    console.error('Bulk import keywords error:', error);
    return c.json({ 
      success: false, 
      message: `Failed to bulk import keywords: ${error.message}` 
    }, 500);
  }
});

// Bulk import global keywords
app.post("/make-server-dc7dce20/bulk-import/global-keywords", async (c) => {
  try {
    const body = await c.req.json();
    const keywords = body.keywords || [];
    
    console.log('=== BULK IMPORT GLOBAL KEYWORDS START ===');
    console.log('Received keywords count:', keywords.length);
    
    let successCount = 0;
    let errorCount = 0;
    const errors: string[] = [];

    for (const keywordData of keywords) {
      try {
        // Check if keyword already exists
        const { data: existingKeyword } = await supabase
          .from('global_keywords')
          .select('id')
          .eq('keyword', keywordData.keyword)
          .single();

        if (existingKeyword) {
          console.log('Keyword already exists, skipping:', keywordData.keyword);
          successCount++;
          continue;
        }

        const { error } = await supabase
          .from('global_keywords')
          .insert({
            keyword: keywordData.keyword,
            category: keywordData.category || null,
            search_volume: keywordData.search_volume || 0,
            competition: keywordData.difficulty || 'medium',
            cpc: 0,
          });

        if (error) {
          // Handle duplicate key error as success (already exists)
          if (error.code === '23505') {
            console.log('Keyword already exists (duplicate key), skipping:', keywordData.keyword);
            successCount++;
          } else {
            throw new Error(error.message);
          }
        } else {
          console.log('Successfully saved global keyword:', keywordData.keyword);
          successCount++;
        }
      } catch (error) {
        console.error('Failed to import keyword:', keywordData.keyword, error);
        errorCount++;
        errors.push(`${keywordData.keyword}: ${error.message}`);
      }
    }

    console.log('=== BULK IMPORT GLOBAL KEYWORDS END ===');
    console.log('Success:', successCount, 'Failed:', errorCount);

    return c.json({
      success: errorCount === 0,
      message: `Imported ${successCount} global keywords successfully${errorCount > 0 ? `, ${errorCount} failed` : ''}`,
      details: { successCount, errorCount, errors },
    });
  } catch (error) {
    console.error('Bulk import global keywords error:', error);
    return c.json({ 
      success: false, 
      message: `Failed to bulk import global keywords: ${error.message}` 
    }, 500);
  }
});

Deno.serve(app.fetch);