
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://lxzwnjhoogxbswwcvwjw.supabase.co'
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imx4enduamhvb2d4YnN3d2N2d2p3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njg0Mjg2OTUsImV4cCI6MjA4NDAwNDY5NX0.lkqxmy_2T8TVksFa-TIba68OtsViPZ82ouTCpfcBUA0'

export const supabase = createClient(supabaseUrl, supabaseKey)
