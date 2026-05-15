generator python_client {
  output_type "python/pydantic"
  output_dir "../"
  version "0.77.0"
}

client<llm> VetRecOpenAI {
  provider openai
  options {
    model env.OPENAI_MODEL
    api_key env.OPENAI_API_KEY
  }
}
