-- Removes the scaffolded References section (heading + #refs div) and the
-- bibliography metadata when the document has no citations, so the section
-- never renders empty. Counting pass modeled on apaquarto's citeprocr.lua;
-- nocite counts as referenced.
local n_citations = 0
local has_nocite = false

local function is_references_header(block)
  return block.t == 'Header'
    and pandoc.utils.stringify(block.content) == 'References'
end

local function is_refs_div(block)
  return block.t == 'Div' and block.identifier == 'refs'
end

-- Recursively strips References headers and #refs divs from a block list.
-- Returns the cleaned list and whether anything was removed.
local function clean_blocks(blocks)
  local out = {}
  local removed = false
  for _, b in ipairs(blocks) do
    if is_refs_div(b) or is_references_header(b) then
      removed = true
    elseif b.t == 'Div' or b.t == 'BlockQuote' then
      local inner, inner_removed = clean_blocks(b.content)
      if inner_removed then
        removed = true
        if #inner > 0 then
          local clone = b:clone()
          clone.content = inner
          out[#out + 1] = clone
        end
        -- divs emptied by the strip (the content-visible wrapper) are dropped
      else
        out[#out + 1] = b
      end
    else
      out[#out + 1] = b
    end
  end
  return out, removed
end

return {
  { Cite = function() n_citations = n_citations + 1 end },
  {
    Meta = function(meta)
      has_nocite = meta.nocite ~= nil
    end,
  },
  {
    Pandoc = function(doc)
      if n_citations > 0 or has_nocite then
        return nil
      end
      local meta = doc.meta
      meta.bibliography = nil
      local blocks, _ = clean_blocks(doc.blocks)
      return pandoc.Pandoc(blocks, meta)
    end,
  },
}
